import { CONTACT, type Company } from './company';
import { UPDATED, type Block, type LegalPage } from './legal';
import { icon, scene, type IconName } from './icons';

const HOW_ICONS: IconName[] = ['plus', 'search', 'phone', 'check'];
const TRUST_ICONS: IconName[] = ['privacy', 'agents', 'lock'];

/**
 * emanet.dev's pages, server-rendered, no scripts. Turkish first: Emanet works in Turkey under
 * Turkish law. The front page also has an English version at /en; the legal pages are Turkish,
 * the text that counts.
 */

/** Text without markup, for a meta description: tags removed until none are left, then no angle brackets at all. */
export function plainText(html: string): string {
  let text = html;
  for (let previous = ''; previous !== text;) {
    previous = text;
    text = text.replace(/<[^>]*>/g, '');
  }
  return text.replace(/[<>]/g, '');
}

export function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Company details go into pages that are otherwise trusted HTML: escape them once, here. */
export const escaped = (c: Company): Company => ({
  name: esc(c.name),
  address: esc(c.address),
  taxOffice: esc(c.taxOffice),
  vkn: esc(c.vkn),
  mersis: esc(c.mersis),
  kep: esc(c.kep),
  email: esc(c.email),
});

export type Lang = 'tr' | 'en';

const KURUMSAL = 'https://kurumsal.emanet.dev';
const SAHA = 'https://saha.emanet.dev';

/** The Emanet mark: the 2earl hands holding something entrusted to them. */
export const MARK =
  '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
  '<path fill="#F15A24" d="M0 0 50 50V100L0 50Z"/>' +
  '<path fill="#F7931E" d="M100 0 50 50V100L100 50Z"/>' +
  '<path fill="#ED1C24" d="M0 50 50 100H15A15 15 0 0 1 0 85Z"/>' +
  '<path fill="#FBB03B" d="M100 50V85A15 15 0 0 1 85 100H50Z"/>' +
  '<path fill="#ED1C24" d="M50 7 66 23 50 39 34 23Z"/>' +
  '</svg>';

/**
 * JSON for a `<script type="application/ld+json">`: `<`, `>` and `&` escaped so no text in it
 * can close the element. It is data, never run, so the site's CSP (no scripts) still holds.
 */
export function jsonLd(item: Record<string, unknown>): string {
  return JSON.stringify(item)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

/** Who runs the site, and its questions, for search engines (schema.org). */
function frontData(lang: Lang, f: Front, company: Company): Record<string, unknown>[] {
  const url = `https://emanet.dev${lang === 'tr' ? '/' : '/en'}`;
  // The legal name only once staff have entered it, never the placeholder.
  const legalName = company.name.startsWith('[') ? {} : { legalName: company.name };
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'Emanet',
      ...legalName,
      url: 'https://emanet.dev/',
      logo: 'https://emanet.dev/icon-512.png',
      email: CONTACT,
      parentOrganization: { '@type': 'Organization', name: '2earl', url: 'https://2earl.com/' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Emanet',
      url: 'https://emanet.dev/',
      inLanguage: ['tr', 'en'],
      publisher: { '@type': 'Organization', name: 'Emanet', url: 'https://emanet.dev/' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      url,
      inLanguage: lang,
      mainEntity: f.faq.map(([q, a]) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
      })),
    },
  ];
}

/** Structured data for legal documents (WebPage + BreadcrumbList). */
function legalData(page: LegalPage): Record<string, unknown>[] {
  const url = `https://emanet.dev${page.path}`;
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: page.title,
      description: plainText(page.lede).slice(0, 160),
      url,
      inLanguage: 'tr',
      isPartOf: { '@type': 'WebSite', name: 'Emanet', url: 'https://emanet.dev/' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Emanet', item: 'https://emanet.dev/' },
        { '@type': 'ListItem', position: 2, name: page.title, item: url },
      ],
    },
  ];
}

interface Meta {
  title: string;
  description: string;
  path: string;
  lang: Lang;
  /** The same page in the other language, if there is one. */
  alternate?: { lang: Lang; path: string };
  /** Structured data for search engines (schema.org), written as JSON-LD. */
  jsonLd?: Record<string, unknown>[];
  /** Keep this page out of search engine indexes (e.g. sign-in choice, 404). */
  noindex?: boolean;
  /** Omit canonical URL (for error pages like 404). */
  omitCanonical?: boolean;
}

const KURUMSAL_SIGNIN = 'https://kurumsal.emanet.dev/signin';
const SAHA_SIGNIN = 'https://saha.emanet.dev/signin';

const LEGAL_NAV: readonly { path: string; tr: string; en: string }[] = [
  { path: '/gizlilik', tr: 'Aydınlatma metni', en: 'Privacy notice (Turkish)' },
  { path: '/kullanim-sartlari', tr: 'Kullanım şartları', en: 'Terms of use (Turkish)' },
  { path: '/cerezler', tr: 'Çerez politikası', en: 'Cookie policy (Turkish)' },
  { path: '/kvkk-basvuru', tr: 'KVKK başvurusu', en: 'Data protection requests (Turkish)' },
  { path: '/kunye', tr: 'Künye', en: 'Company details (Turkish)' },
];

/** The two places to sign in to, each saying who it is for. Staff use Merkez's own address. */
function signinChoices(t: boolean): string {
  return `<a class="signin-choice" href="${KURUMSAL_SIGNIN}">
        <span class="signin-icon">${icon('partners')}</span>
        <span class="signin-copy"><strong>Emanet Kurumsal</strong><span>${t ? 'Bankalar ve varlık yönetim şirketlerinin ekipleri' : 'Teams of banks and asset management companies'}</span></span>
      </a>
      <a class="signin-choice" href="${SAHA_SIGNIN}">
        <span class="signin-icon">${icon('agents')}</span>
        <span class="signin-copy"><strong>Emanet Saha</strong><span>${t ? 'Saha görevlileri; başvuru da buradan' : 'Field agents; apply here too'}</span></span>
      </a>`;
}

/** Giriş in the header: a menu without script (details), with the two apps. */
function signinMenu(t: boolean): string {
  return `<details class="signin-menu">
    <summary class="button ghost signin">${t ? 'Giriş' : 'Sign in'}</summary>
    <div class="signin-panel">
      <p class="signin-ask">${t ? 'Nereye giriş yapacaksınız?' : 'Where are you signing in?'}</p>
      ${signinChoices(t)}
      <p class="small">${t ? 'İkisinde de 2earl hesabınızla girersiniz.' : 'Both use your 2earl account.'}</p>
    </div>
  </details>`;
}

/** /giris: the same choice as a page, for a bookmark or a link from elsewhere. */
export function signinPage(lang: Lang, company: Company, draft: boolean): string {
  const t = lang === 'tr';
  return layout(
    {
      title: t ? 'Giriş · Emanet' : 'Sign in · Emanet',
      description: t
        ? 'Emanet Kurumsal’a ya da Emanet Saha’ya 2earl hesabınızla girin.'
        : 'Sign in to Emanet Kurumsal or Emanet Saha with your 2earl account.',
      path: t ? '/giris' : '/en/login',
      lang,
      alternate: t ? { lang: 'en', path: '/en/login' } : { lang: 'tr', path: '/giris' },
      noindex: true,
    },
    `<article class="doc signin-page">
      <p class="eyebrow">${icon('lock')}<span>${t ? '2earl kimlik doğrulaması' : '2earl single sign-on'}</span></p>
      <h1>${t ? 'Nereye giriş yapacaksınız?' : 'Where are you signing in?'}</h1>
      <p class="lede">${t ? 'Rolünüze göre devam edeceğiniz uygulamayı seçin.' : 'Choose the application that matches your role.'}</p>
      <div class="signin-choices">${signinChoices(t)}</div>
      <div class="signin-foot">
        <p class="small">${t ? 'İkisinde de 2earl hesabınızla girersiniz. Kurumunuz Emanet’i henüz kullanmıyorsa' : 'Both use your 2earl account. If your company doesn’t use Emanet yet,'} <a href="${KURUMSAL}/request">${t ? 'davet isteyin' : 'ask for an invitation'}</a>.</p>
      </div>
    </article>`,
    company,
    draft,
  );
}

/** Shown on every page while Emanet is a preview (emanet-core docs/DESIGN.md §23). */
function previewNote(t: boolean): string {
  return `<aside class="preview" role="note" data-nosnippet><div><strong>${t ? 'Ön izleme' : 'Preview'}</strong> ${
    t
      ? 'Emanet henüz hizmet vermiyor: işletecek şirketin kuruluşu ve sözleşmeler tamamlanmadı. Bu sitedeki metinler taslaktır; başvuru, kayıt ve sözleşme kabul edilmiyor.'
      : 'Emanet does not provide its service yet: the company that will run it is still being set up and the agreements are not final. The texts on this site are drafts; no applications, sign-ups or agreements are accepted.'
  } <a href="mailto:${CONTACT}">${CONTACT}</a></div></aside>`;
}

function layout(meta: Meta, body: string, company: Company, draft: boolean): string {
  const t = meta.lang === 'tr';
  const url = `https://emanet.dev${meta.path}`;
  const alt = meta.alternate;
  const image = `https://emanet.dev/og-${t ? 'tr' : 'en'}.png`;
  const imageAlt = t
    ? 'Emanet: yakalama şerhli aracınız, yediemine kadar'
    : 'Emanet: your vehicle under a seizure order, all the way into custody';
  // Legal pages are in Turkish: their sections are on the Turkish front page.
  const home = t ? '/' : '/en';
  const robots = meta.noindex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1';
  const footerLinks = LEGAL_NAV.map((item) => {
    const current = meta.path === item.path ? ' aria-current="page"' : '';
    return `<a href="${item.path}"${current}>${t ? item.tr : item.en}</a>`;
  }).join('\n    ');
  return `<!doctype html>
<html lang="${meta.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.description)}">
${meta.omitCanonical ? '' : `<link rel="canonical" href="${url}">`}
${alt ? `<link rel="alternate" hreflang="${meta.lang}" href="${url}"><link rel="alternate" hreflang="${alt.lang}" href="https://emanet.dev${alt.path}">` : ''}
<meta name="robots" content="${robots}">
${alt ? `<link rel="alternate" hreflang="x-default" href="https://emanet.dev${t ? meta.path : alt.path}">` : ''}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Emanet">
<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.description)}">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="${t ? 'tr_TR' : 'en_GB'}">
${alt ? `<meta property="og:locale:alternate" content="${t ? 'en_GB' : 'tr_TR'}">` : ''}
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(imageAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(meta.title)}">
<meta name="twitter:description" content="${esc(meta.description)}">
<meta name="twitter:image" content="${image}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#f6f7f9">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0d0e11">
<link rel="stylesheet" href="/site.css">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/icon.svg" type="image/svg+xml" sizes="any">
<link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
${(meta.jsonLd ?? []).map((item) => `<script type="application/ld+json">${jsonLd(item)}</script>`).join('\n')}
</head>
<body id="top">
<a class="skip" href="#main">${t ? 'İçeriğe geç' : 'Skip to content'}</a>
<header class="top">
  <a class="brand" href="${home}"${meta.path === home ? ' aria-current="page"' : ''}>${MARK}<span>Emanet</span></a>
  <nav aria-label="${t ? 'Bu sitede' : 'On this site'}">
    <a href="${home}#how">${t ? 'Nasıl işler' : 'How it works'}</a>
    <a href="${home}#companies">${t ? 'Kurumlar' : 'Companies'}</a>
    <a href="${home}#agents">${t ? 'Saha görevlileri' : 'Field agents'}</a>
    <a href="${home}#faq">${t ? 'Sık sorulanlar' : 'FAQ'}</a>
    <a href="${home}#contact">${t ? 'İletişim' : 'Contact'}</a>
    ${alt ? `<a class="lang-switch" href="${alt.path}" hreflang="${alt.lang}" lang="${alt.lang}">${alt.lang === 'en' ? 'English' : 'Türkçe'}</a>` : ''}
  </nav>
  ${signinMenu(t)}
</header>
${draft ? previewNote(t) : ''}
<main id="main">
${body}
</main>
<footer class="foot">
  <div class="foot-brand">
    <p class="brand small">${MARK}<span>Emanet</span></p>
    <p>${t ? 'Emanet, 2earl’ün bir hizmetidir. Kamu kurumu değildir; icra işlemi yapmaz.' : 'Emanet is a 2earl service. It is not a public authority and takes no enforcement action.'}</p>
    <p>${esc(company.name)} · <a href="mailto:${CONTACT}">${CONTACT}</a></p>
  </div>
  <nav aria-label="${t ? 'Yasal' : 'Legal'}">
    ${footerLinks}
  </nav>
</footer>
</body>
</html>`;
}

// ---- Front page -----------------------------------------------------------------------------------

interface Front {
  title: string;
  description: string;
  eyebrow: string;
  h1: string;
  lede: string;
  forCompanies: string;
  forAgents: string;
  example: string;
  caseBadge: string;
  caseStatus: string;
  steps: [string, string, string][];
  feeNote: string;
  how: string;
  howSteps: [string, string][];
  companiesTag: string;
  companiesH: string;
  companies: string[];
  companiesCta: string;
  companiesSignin: string;
  companiesAsk: string;
  agentsTag: string;
  agentsH: string;
  agents: string[];
  agentsCta: string;
  agentsSignin: string;
  devH: string;
  devText: string;
  devCta: string;
  trust: [string, string][];
  rulesH: string;
  rules: string[];
  contact: string;
  existingH: string;
  newCompany: string;
  newCompanyCta: string;
  newCompanyMail: string;
  newCompanySubject: string;
  existing: string;
  faqH: string;
  faq: [string, string][];
  contactNav: string;
}

const FRONT: Record<Lang, Front> = {
  tr: {
    title: 'Emanet: yakalama şerhli araçlar, kolluk eliyle yediemine',
    description:
      'Emanet, alacaklıların yakalama şerhli araçlarını doğrulanmış saha görevlileriyle bulur, kolluğa bildirir ve yediemine teslimi belgeler. Ücret yalnızca teslimde.',
    eyebrow: 'Türkiye · Yakalama şerhi ve yediemin süreci',
    h1: 'Yakalama şerhli aracınız, yediemine kadar.',
    lede: 'Alacaklılar araçlarını ekler. Kimliği doğrulanmış saha görevlileri bu araçları sokakta arar; gördüklerinde 112’yi arar. Kolluk aracı yakalar ve yediemine teslim eder. Siz her adımı belgeleriyle görürsünüz ve yalnızca teslim edilen araç için ödersiniz.',
    forCompanies: 'Kurumunuz için davet isteyin',
    forAgents: 'Saha görevlisi olun',
    example: 'Örnek bir dosya',
    caseBadge: 'Dosya #2026/12345',
    caseStatus: 'Yedieminde',
    steps: [
      ['09:12', 'Dosya eklendi', 'İcra dairesi ve dosya numarasıyla'],
      ['14:03', 'Araç görüldü', 'Saha görevlisi fotoğrafladı, 112’yi aradı'],
      ['14:41', 'Kolluk yakaladı', 'Tutanak düzenlendi'],
      ['16:20', 'Yedieminde', 'Teslim tutanağı dosyada'],
    ],
    feeNote: 'Ücret yalnızca bu son adımda.',
    how: 'Nasıl işler',
    howSteps: [
      [
        'Aracı ekleyin',
        'Form, CSV dosyası veya API ile. Plaka, şasi numarası, icra dairesi ve dosya numarası; aracın aranabileceği yerler.',
      ],
      [
        'Saha görevlisi arar',
        'Görevli aracı üstlenir, adresleri yalnızca o süre boyunca görür. Borçlunun adını ve borcunu hiç görmez.',
      ],
      [
        'Görünce 112',
        'Görevli aracın fotoğrafını konumuyla gönderir ve kolluğu arar. Araca dokunmaz, kimseyi beklemez.',
      ],
      [
        'Kolluk teslim eder',
        'Kolluk aracı yakalar ve yediemine teslim eder. Tutanaklar ve fotoğraflar dosyanıza, bildirim sisteminize gelir.',
      ],
    ],
    companiesTag: 'Emanet Kurumsal',
    companiesH: 'Bankalar ve varlık yönetim şirketleri',
    companies: [
      'Teslim olmayan araç için ücret yok; ücret aracı eklediğiniz anda sabitlenir.',
      'Form, CSV, API ve webhook; her dosyanın zaman çizelgesi ve teslim belgeleri.',
      'Ekibiniz 2earl hesaplarıyla, iki adımlı doğrulamayla ve rollerle girer.',
      'Veriler AB’de, KVKK’ya ve bankaların destek hizmeti kurallarına uygun sözleşmeyle.',
    ],
    companiesCta: 'Davet isteyin',
    companiesSignin: 'Kurumsal girişi',
    companiesAsk:
      'Emanet’e davetle girilir. Kurumunuz zaten kullanıyorsa sağ üstteki Giriş’ten Emanet Kurumsal’ı seçip 2earl hesabınızla girin.',
    agentsTag: 'Emanet Saha',
    agentsH: 'Saha görevlileri',
    agents: [
      'Kendi saatinizde, kendi şehrinizde araç arayın.',
      'Araç yediemine ulaşınca ödemeniz kendi adınıza IBAN’a gelir.',
      'Başlamadan önce kimliğiniz ve banka hesabınız doğrulanır.',
    ],
    agentsCta: 'Emanet Saha’ya başvurun',
    agentsSignin: 'Saha girişi',
    devH: 'Sistemlerinizle konuşur',
    devText:
      'Dosyaları API ile ekleyin, teslimleri webhook ile alın. OpenAPI belgesi Postman’e veya kod üretecinize doğrudan aktarılır.',
    devCta: 'API başvurusu',
    trust: [
      ['Yalnızca kolluk yakalar', 'Görevli araca dokunmaz; aracı görür ve 112’yi arar.'],
      [
        'Kimliği doğrulanmış görevliler',
        'E-posta, T.C. kimlik no, görüntülü görüşme ve kendi adına IBAN.',
      ],
      [
        'Veriler AB’de, KVKK’ya uygun',
        'Adresler yalnızca arama süresince görünür, dosya kapanınca silinir.',
      ],
    ],
    rulesH: 'Kurallarımız',
    rules: [
      'Kişi değil araç aranır. Kimse takip edilmez.',
      'Araca dokunulmaz, çekilmez, taşınmaz. Yakalama ve teslim yalnızca kolluğun işidir.',
      'Borç konuşulmaz, para alınmaz.',
      'Adresler yalnızca aracı arayan görevliye, yalnızca o süre için gösterilir; her görüntüleme kaydedilir.',
      'Emanet bir kamu kurumu değildir ve icra işlemi yapmaz.',
    ],
    contact: 'Kurumunuzu Emanet’e almak veya sorularınız için',
    existingH: 'Mevcut kullanıcılar ve iletişim',
    newCompany:
      'Emanet Kurumsal’a davetle girilir. Kurumunuzu tanıtın; sözleşmeyi ve fiyat listesini birlikte hazırlayalım, ekibinize davet gönderelim.',
    newCompanyCta: 'Davet isteyin',
    newCompanyMail: 'Önce konuşmak isterseniz:',
    newCompanySubject: 'Emanet Kurumsal hakkında',
    existing:
      'Zaten kullanıyor musunuz? Sorularınızı uygulamanın içinden, Emanet Kurumsal’da “Destek”, Emanet Saha’da “Yardım” bölümünden gönderin; yanıtı orada görürsünüz.',
    faqH: 'Sık sorulanlar',
    faq: [
      [
        'Ne kadar ödüyoruz?',
        'Yalnızca yediemine teslim edilen araç için, sözleşmenizdeki fiyat listesine göre bir ücret. Ücret aracı eklediğiniz anda sabitlenir; bulunmayan, geri çektiğiniz ya da süresi dolan dosya için ücret yoktur.',
      ],
      [
        'Aynı araç için başka bir alacaklı da varsa?',
        'Her alacaklının dosyası ayrıdır ve birbirini görmez. Araç teslim edildiğinde o anda etkin dosyası olan her alacaklı kendi ücretini öder; saha görevlisine bir kez ödenir. Araç zaten yedieminde iken eklenen dosya için ücret alınmaz.',
      ],
      [
        'Nasıl giriş yapılır?',
        'Sağ üstteki Giriş’ten, 2earl hesabınızla: kurumların ekipleri Emanet Kurumsal’ı, saha görevlileri Emanet Saha’yı seçer.',
      ],
      [
        'Aracı kim yakalıyor?',
        'Yalnızca kolluk. Saha görevlisi aracı görür, fotoğraflar ve 112’yi arar. Araca dokunmaz, çekmez, borçluyla konuşmaz.',
      ],
      [
        'Görevliler borçluyu görüyor mu?',
        'Hayır. Görevli plakayı, aracı ve aranacak adresleri yalnızca aracı üstlendiği süre boyunca görür. Borçlunun adını ve borcunu hiç görmez; her adres görüntülemesi kaydedilir.',
      ],
      [
        'Kimler saha görevlisi olabilir?',
        '18 yaşını doldurmuş, T.C. kimlik numarası, kendi adına IBAN’ı ve e-Devlet’ten adli sicil kaydı ve nüfus kayıt örneği olan herkes başvurabilir. Başlamadan önce kısa bir görüntülü görüşme yapılır.',
      ],
      [
        'Görevliye ödeme ne zaman yapılır?',
        'Araç yediemine ulaşıp alacaklı ödemesini yaptıktan sonra, görevlinin kendi adına IBAN’ına. Her ödemenin özeti Emanet Saha’da görünür ve indirilebilir.',
      ],
      [
        'Sistemlerimizle bağlantı kurabilir miyiz?',
        'Evet. Dosyaları API veya CSV ile ekleyebilir, teslim ve diğer olayları webhook ile alabilirsiniz. Belgeler herkese açıktır.',
      ],
    ],
    contactNav: 'İletişim',
  },
  en: {
    title: 'Emanet: vehicles under seizure orders, into custody by the police',
    description:
      'Emanet helps creditors in Turkey find vehicles under seizure orders with verified field agents, reports them to the police and documents their delivery into custody. You pay only on delivery.',
    eyebrow: 'Turkey · Seizure & custody workflow',
    h1: 'Your vehicle under a seizure order, all the way into custody.',
    lede: 'Creditors add their vehicles. Verified field agents look for them on the street and call 112 when they see one. The police take the vehicle into a custodian car park. You see every step with its documents, and you pay only for vehicles that reach custody.',
    forCompanies: 'Ask for an invitation',
    forAgents: 'Become a field agent',
    example: 'An example case',
    caseBadge: 'Case #2026/12345',
    caseStatus: 'In custody',
    steps: [
      ['09:12', 'Case added', 'With the enforcement office and file number'],
      ['14:03', 'Vehicle seen', 'The agent took a photo and called 112'],
      ['14:41', 'Police seized it', 'A report was made'],
      ['16:20', 'In custody', 'The custodian’s receipt is on the case'],
    ],
    feeNote: 'The fee is due only at this last step.',
    how: 'How it works',
    howSteps: [
      [
        'Add the vehicle',
        'By form, CSV file or API: plate, chassis number, enforcement office and file number, and where it might be.',
      ],
      [
        'An agent looks',
        'The agent takes the vehicle and sees its addresses only while they look. They never see the debtor’s name or debt.',
      ],
      [
        'Seen, then 112',
        'The agent sends a photo with its location and calls the police. They don’t touch the vehicle or wait for anyone.',
      ],
      [
        'The police deliver',
        'The police seize the vehicle and take it to a custodian car park. Reports and photos come to your case and your systems.',
      ],
    ],
    companiesTag: 'Emanet Kurumsal',
    companiesH: 'Banks and asset management companies',
    companies: [
      'No fee for vehicles that aren’t delivered; the fee is fixed when you add the vehicle.',
      'Form, CSV, API and webhooks; a timeline and custody documents for every case.',
      'Your team signs in with 2earl accounts, two-step verification and roles.',
      'Data in the EU, under an agreement written for KVKK and banks’ outsourcing rules.',
    ],
    companiesCta: 'Ask for an invitation',
    companiesSignin: 'Kurumsal sign in',
    companiesAsk:
      'Emanet is by invitation. If your company already uses it, choose Emanet Kurumsal under Sign in at the top and use your 2earl account.',
    agentsTag: 'Emanet Saha',
    agentsH: 'Field agents',
    agents: [
      'Look for vehicles in your own city, on your own time.',
      'When a vehicle reaches custody, you’re paid to an IBAN in your own name.',
      'Your identity and bank account are checked before you start.',
    ],
    agentsCta: 'Apply to Emanet Saha',
    agentsSignin: 'Saha sign in',
    devH: 'It talks to your systems',
    devText:
      'Add cases through the API and hear about deliveries by webhook. The OpenAPI document imports straight into Postman or your code generator.',
    devCta: 'API reference',
    trust: [
      ['Only the police seize', 'An agent never touches the vehicle; they see it and call 112.'],
      [
        'Agents with a verified identity',
        'Email, national ID number, a video call, and an IBAN in their own name.',
      ],
      [
        'Data in the EU, under KVKK',
        'Addresses show only during the search and are erased when the case closes.',
      ],
    ],
    rulesH: 'Our rules',
    rules: [
      'We look for vehicles, not people. Nobody is followed.',
      'Nobody touches, tows or moves a vehicle. Seizure and delivery are for the police alone.',
      'No talk of debts, no money taken.',
      'Addresses are shown only to the agent looking, only for that time; every view is recorded.',
      'Emanet is not a public authority and takes no enforcement action.',
    ],
    contact: 'To bring your company to Emanet, or with any question',
    existingH: 'Existing users and direct contact',
    newCompany:
      'Emanet Kurumsal is by invitation. Tell us about your company; we prepare the agreement and the price list with you and invite your team.',
    newCompanyCta: 'Ask for an invitation',
    newCompanyMail: 'To talk first:',
    newCompanySubject: 'About Emanet Kurumsal',
    existing:
      'Already using Emanet? Ask from inside the app, under Support in Emanet Kurumsal or Help in Emanet Saha; the answer appears there.',
    faqH: 'Questions',
    faq: [
      [
        'What do we pay?',
        'A fee only for vehicles that reach a custodian car park, by the price list in your agreement. The fee is fixed when you add the vehicle; nothing is due for a case that is not found, that you withdraw or that expires.',
      ],
      [
        'What if another creditor wants the same vehicle?',
        'Each creditor’s case is separate and neither sees the other. When the vehicle is delivered, every creditor with an active case at that moment pays its own fee; the agent is paid once. A case added while the vehicle is already in custody costs nothing.',
      ],
      [
        'How do we sign in?',
        'From Sign in at the top, with your 2earl account: company teams choose Emanet Kurumsal, field agents choose Emanet Saha.',
      ],
      [
        'Who seizes the vehicle?',
        'Only the police. A field agent sees the vehicle, takes a photo and calls 112. They never touch or tow it and never speak to the debtor.',
      ],
      [
        'Do agents see the debtor?',
        'No. An agent sees the plate, the vehicle and the places to look, only while they hold the vehicle. They never see the debtor’s name or debt, and every look at an address is recorded.',
      ],
      [
        'Who can become a field agent?',
        'Anyone 18 or older with a Turkish ID number, an IBAN in their own name, and a criminal record and a population register extract from e-Devlet. There is a short video call before they start.',
      ],
      [
        'When is an agent paid?',
        'After the vehicle reaches custody and the creditor has paid, to an IBAN in the agent’s own name. Each payment’s statement is in Emanet Saha and can be downloaded.',
      ],
      [
        'Can it connect to our systems?',
        'Yes. Add cases by API or CSV, and receive deliveries and other events by webhook. The reference is public.',
      ],
    ],
    contactNav: 'Contact',
  },
};

export function front(lang: Lang, company: Company, draft: boolean): string {
  const f = FRONT[lang];
  const body = `
<section class="hero">
  <div class="hero-text">
    <p class="eyebrow">${icon('privacy')}<span>${f.eyebrow}</span></p>
    <h1>${f.h1}</h1>
    <p class="lede">${f.lede}</p>
    <p class="ctas">
      <a class="button" href="${KURUMSAL}/request">${f.forCompanies} ${icon('arrow')}</a>
      <a class="button ghost" href="${SAHA}">${f.forAgents}</a>
    </p>
  </div>
  <figure class="case" aria-label="${f.example}">
    <figcaption class="case-head">
      <span>${f.example} · <strong>${f.caseBadge}</strong></span>
      <span class="pill good">${icon('check')} ${f.caseStatus}</span>
    </figcaption>
    <p class="plate" translate="no"><span>34 EMN 026</span></p>
    <ol class="journey">
      ${f.steps
        .map(
          ([time, what, detail], i) =>
            `<li${i === f.steps.length - 1 ? ' class="done"' : ''}><time>${time}</time><strong>${what}</strong><span>${detail}</span></li>`,
        )
        .join('')}
    </ol>
    <p class="fee">${icon('check')} <span>${f.feeNote}</span></p>
  </figure>
</section>

<section class="trust" aria-label="${lang === 'tr' ? 'Temel ilkeler' : 'Key principles'}">
  ${f.trust.map(([h, p], i) => `<div>${icon(TRUST_ICONS[i] ?? 'check')}<div><strong>${h}</strong><span>${p}</span></div></div>`).join('')}
</section>

<section class="how" id="how">
  <h2>${f.how}</h2>
  <ol>
    ${f.howSteps.map(([h, p], i) => `<li><span class="how-icon">${icon(HOW_ICONS[i] ?? 'check')}</span><h3>${h}</h3><p>${p}</p></li>`).join('')}
  </ol>
</section>

<section class="audiences">
  <div class="aud-card" id="companies">
    <div class="aud-top">
      <span class="aud-icon">${icon('partners')}</span>
      <span class="role-badge">${f.companiesTag}</span>
    </div>
    <h2>${f.companiesH}</h2>
    <ul>${f.companies.map((x) => `<li>${x}</li>`).join('')}</ul>
    <div class="aud-foot">
      <p class="ctas">
        <a class="button" href="${KURUMSAL}/request">${f.companiesCta} ${icon('arrow')}</a>
        <a class="button ghost" href="${KURUMSAL_SIGNIN}">${f.companiesSignin}</a>
      </p>
      <p class="small">${f.companiesAsk}</p>
    </div>
  </div>
  <div class="aud-card" id="agents">
    <div class="aud-top">
      <span class="aud-icon">${icon('agents')}</span>
      <span class="role-badge">${f.agentsTag}</span>
    </div>
    <h2>${f.agentsH}</h2>
    <ul>${f.agents.map((x) => `<li>${x}</li>`).join('')}</ul>
    <div class="aud-foot">
      <p class="ctas">
        <a class="button ghost" href="${SAHA}">${f.agentsCta} ${icon('arrow')}</a>
        <a class="button subtle" href="${SAHA_SIGNIN}">${f.agentsSignin}</a>
      </p>
    </div>
  </div>
</section>

<section class="dev">
  <div>
    <h2>${icon('code')} ${f.devH}</h2>
    <p>${f.devText}</p>
    <p><a class="button ghost" href="${KURUMSAL}/docs/api">${f.devCta} ${icon('arrow')}</a></p>
  </div>
  <div class="code-card" translate="no" aria-hidden="true">
    <div class="code-bar">
      <span class="method">POST</span>
      <span class="endpoint">/api/v1/cases</span>
      <span class="spec">OpenAPI 3.1</span>
    </div>
    <pre>{
  <span class="tok-k">"external_ref"</span>: <span class="tok-s">"K-2026-0001"</span>,
  <span class="tok-k">"plate"</span>: <span class="tok-s">"34 EMN 026"</span>,
  <span class="tok-k">"vin"</span>: <span class="tok-s">"VF1RJA00061234567"</span>,
  <span class="tok-k">"icra_file_no"</span>: <span class="tok-s">"2026/12345"</span>,
  <span class="tok-k">"legal_basis"</span>: <span class="tok-s">"rehin"</span>
}

<span class="tok-e">→ webhook  case.delivered</span></pre>
  </div>
</section>

<section class="rules">
  <div class="rules-head">${scene('shield')}<h2>${f.rulesH}</h2></div>
  <ul>${f.rules.map((x) => `<li>${x}</li>`).join('')}</ul>
</section>

<section class="faq" id="faq" aria-labelledby="faq-heading">
  <h2 id="faq-heading">${f.faqH}</h2>
  ${f.faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}
</section>

<section class="contact" id="contact">
  <h2>${f.contactNav}</h2>
  <div class="contact-grid">
    <div class="contact-card">
      <h3>${f.companiesH}</h3>
      <p>${f.newCompany}</p>
      <p><a class="button" href="${KURUMSAL}/request">${f.newCompanyCta} ${icon('arrow')}</a></p>
      <p class="small">${f.newCompanyMail} <a href="mailto:${CONTACT}?subject=${encodeURIComponent(f.newCompanySubject)}">${CONTACT}</a></p>
    </div>
    <div class="contact-card">
      <h3>${f.existingH}</h3>
      <p>${f.existing}</p>
      <p class="contact-mail">${icon('mail')} <span>${f.contact}: <a href="mailto:${CONTACT}">${CONTACT}</a></span></p>
    </div>
  </div>
</section>`;
  return layout(
    {
      title: f.title,
      description: f.description,
      path: lang === 'tr' ? '/' : '/en',
      lang,
      alternate: lang === 'tr' ? { lang: 'en', path: '/en' } : { lang: 'tr', path: '/' },
      jsonLd: frontData(lang, f, company),
    },
    body,
    company,
    draft,
  );
}

// ---- Legal pages ----------------------------------------------------------------------------------

/** A legal page. Its text is trusted HTML written in src/legal.ts, with company values escaped. */
export function legal(page: LegalPage, company: Company, draft: boolean): string {
  const paragraphs = (list: string[] | undefined) =>
    (list ?? []).map((p) => `<p>${p}</p>`).join('');
  const table = (b: Block, headingId: string) => {
    if (!b.table) return '';
    // A table without headings is a list of facts.
    if (b.table.head.every((h) => h === '')) {
      return `<dl class="facts">${b.table.rows.map(([k = '', v = '']) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
    }
    const head = b.table.head.map((h) => `<th scope="col">${h}</th>`).join('');
    const rows = b.table.rows
      .map(
        (r) =>
          `<tr>${r.map((cell, i) => (i === 0 ? `<th scope="row">${cell}</th>` : `<td>${cell}</td>`)).join('')}</tr>`,
      )
      .join('');
    return `<div class="table" tabindex="0" role="region" aria-labelledby="${headingId}"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
  };
  // A section with a table: the table, then its notes. Otherwise paragraphs, then the list.
  const sections = page.blocks
    .map((b, i) => {
      const id = `b${String(i)}`;
      const headingId = `${id}-h`;
      return `<section id="${id}"><h2 id="${headingId}">${b.h} <a class="anchor" href="#${id}" aria-label="Bağlantı: ${esc(plainText(b.h))}">#</a></h2>${
        b.table
          ? table(b, headingId) + paragraphs(b.p)
          : paragraphs(b.p) +
            (b.list ? `<ul>${b.list.map((x) => `<li>${x}</li>`).join('')}</ul>` : '')
      }</section>`;
    })
    .join('');
  const hasToc = page.blocks.length > 4;
  const toc = hasToc
    ? `<nav class="toc" aria-label="İçindekiler"><p class="toc-title">İçindekiler</p><ol>${page.blocks
        .map((b, i) => `<li><a href="#b${String(i)}">${b.h.replace(/^\d+\.\s*/, '')}</a></li>`)
        .join('')}</ol></nav>`
    : '';
  const switcher = `<nav class="legal-nav" aria-label="Yasal belgeler">${LEGAL_NAV.map(
    (item) =>
      `<a href="${item.path}"${page.path === item.path ? ' aria-current="page"' : ''}>${item.tr}</a>`,
  ).join('')}</nav>`;
  return layout(
    {
      title: `${page.title}${draft ? ' (taslak)' : ''} · Emanet`,
      description: plainText(page.lede).slice(0, 160),
      path: page.path,
      lang: 'tr',
      jsonLd: legalData(page),
    },
    `<div class="doc-shell${hasToc ? ' with-toc' : ''}">
      ${switcher}
      <article class="doc">
        <header class="doc-head">
          <h1>${page.title}${draft ? ' <span class="draft">Taslak</span>' : ''}</h1>
          <p class="lede">${page.lede}</p>
          ${draft ? '<p class="draft-note">Bu metin taslaktır ve yürürlükte değildir. Emanet henüz hizmet vermiyor; hizmet başladığında hukuki incelemeden geçmiş son hâli yayımlanacaktır.</p>' : ''}
          <p class="updated">${icon('clock')} <span>Son güncelleme: ${UPDATED}</span></p>
        </header>
        <div class="doc-grid">
          ${hasToc ? `<aside class="doc-aside">${toc}</aside>` : ''}
          <div class="doc-body">
            ${sections}
            <p class="back-top"><a href="#top">Yukarı dön ↑</a></p>
          </div>
        </div>
      </article>
    </div>`,
    company,
    draft,
  );
}

export function notFound(company: Company, draft: boolean, lang: Lang = 'tr'): string {
  const t = lang === 'tr';
  const home = t ? '/' : '/en';
  const signin = t ? '/giris' : '/en/login';
  return layout(
    {
      title: t ? 'Sayfa bulunamadı · Emanet' : 'Page not found · Emanet',
      description: t ? 'Bu sayfa yok.' : 'This page does not exist.',
      path: '/404',
      lang,
      noindex: true,
      omitCanonical: true,
    },
    `<article class="doc not-found">
      <div class="not-found-card">
        ${scene('road')}
        <p class="eyebrow"><span>HTTP 404</span></p>
        <h1>${t ? 'Bu sayfa yok.' : 'This page does not exist.'}</h1>
        <p class="lede">${t ? 'Aradığınız adres taşınmış ya da hiç var olmamış olabilir.' : 'The address you followed may have moved or never existed.'}</p>
        <p class="ctas">
          <a class="button" href="${home}">${t ? 'Ana sayfaya dönün' : 'Back to home'} ${icon('arrow')}</a>
          <a class="button ghost" href="${signin}">${t ? 'Giriş' : 'Sign in'}</a>
        </p>
        <p class="small">${t ? 'Bir hata olduğunu düşünüyorsanız' : 'If you think something is broken, write to'} <a href="mailto:${CONTACT}">${CONTACT}</a>${t ? ' adresine yazın.' : '.'}</p>
      </div>
    </article>`,
    company,
    draft,
  );
}
