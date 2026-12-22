import { env, exports } from 'cloudflare:workers';
import { afterEach, describe, expect, it } from 'vitest';

const get = (path: string) =>
  exports.default.fetch(new Request(`https://emanet.dev${path}`, { redirect: 'manual' }));
const core = () =>
  env.CORE as unknown as {
    testSet(value: unknown): Promise<void>;
    testPreview(value: boolean): Promise<void>;
  };

afterEach(async () => {
  await core().testPreview(true);
  await core().testSet({
    name: '2earl Teknoloji A.Ş.',
    address: 'Maslak Mah. Büyükdere Cad. No: 255, Sarıyer, İstanbul',
    taxOffice: 'Maslak',
    vkn: '0123456789',
    mersis: '0012345678900015',
    kep: '2earl@hs01.kep.tr',
    email: 'iletisim@emanet.dev',
  });
});

describe('emanet.dev', () => {
  it('gives the front page what search engines and link previews need', async () => {
    const html = await (await get('/')).text();
    expect(html).toContain('<link rel="canonical" href="https://emanet.dev/">');
    expect(html).toContain('hreflang="x-default" href="https://emanet.dev/"');
    expect(html).toContain('<meta property="og:image" content="https://emanet.dev/og-tr.png">');
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image">');
    expect(html).toContain('<meta name="robots" content="index, follow');
    expect(html).toContain('"@type":"WebSite"');
    expect(html).toContain('<link rel="apple-touch-icon"');
    const en = await (await get('/en')).text();
    expect(en).toContain('content="https://emanet.dev/og-en.png"');
    expect((await get('/og-tr.png')).headers.get('Content-Type')).toBe('image/png');
    expect((await get('/favicon.ico')).status).toBe(200);
    const map = await (await get('/sitemap.xml')).text();
    expect(map).toContain('hreflang="en" href="https://emanet.dev/en"');
  });

  it('serves the front page in Turkish, and in English at /en', async () => {
    const tr = await get('/');
    expect(tr.status).toBe(200);
    const html = await tr.text();
    expect(html).toContain('<html lang="tr">');
    expect(html).toContain('https://kurumsal.emanet.dev');
    expect(html).toContain('https://saha.emanet.dev');
    expect(html).toContain('hreflang="en"');
    expect(html).toContain('iletisim@emanet.dev');
    const en = await (await get('/en')).text();
    expect(en).toContain('<html lang="en">');
    // Giriş in the header asks where: Kurumsal or Saha, never Merkez.
    expect(html).toContain('<summary class="button ghost signin">Giriş</summary>');
    expect(en).toContain('<summary class="button ghost signin">Sign in</summary>');
    expect(html).toContain('href="https://kurumsal.emanet.dev/signin"');
    expect(html).toContain('href="https://saha.emanet.dev/signin"');
    expect(html).not.toContain('merkez.emanet.dev');
    expect(html).not.toContain('Kurumlar için giriş');
    expect(html).toContain('href="https://kurumsal.emanet.dev/request"');
    // A new company has a way in, and existing users are sent to support inside the apps.
    expect(html).toContain('mailto:iletisim@emanet.dev?subject=');
    expect(html).toContain('id="contact"');
    expect(html).toContain('<details><summary>Ne kadar ödüyoruz?</summary>');
    expect(en).toContain('under Support in Emanet Kurumsal or Help in Emanet Saha');
  });

  it('offers the same choice as a page, and keeps it out of search', async () => {
    const tr = await (await get('/giris')).text();
    expect(tr).toContain('Nereye giriş yapacaksınız?');
    expect(tr).toContain('class="signin-choices"');
    expect(tr).not.toContain('merkez.emanet.dev');
    const en = await (await get('/en/login')).text();
    expect(en).toContain('Where are you signing in?');
    expect(en).toContain('href="https://saha.emanet.dev/signin"');
    const old = await get('/login');
    expect(old.status).toBe(301);
    expect(old.headers.get('Location')).toBe('/giris');
    const robots = await (await get('/robots.txt')).text();
    expect(robots).toContain('Disallow: /giris');
    expect(robots).toContain('Disallow: /en/login');
  });

  it('sets no cookie, runs no script and is safe to frame nowhere', async () => {
    for (const path of ['/', '/en', '/gizlilik', '/cerezler']) {
      const response = await get(path);
      expect(response.headers.get('Set-Cookie')).toBeNull();
      expect(response.headers.get('Content-Security-Policy')).toContain("default-src 'none'");
      expect(response.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'");
      // Structured data is the only script element, and it is data, never run.
      const html = await response.text();
      expect(
        html.replace(/<script type="application\/ld\+json">[^<]*<\/script>/g, ''),
      ).not.toContain('<script');
    }
  });

  it('describes the organization and its questions for search engines', async () => {
    const html = await (await get('/en')).text();
    const blocks = [
      ...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g),
    ].map((m) => JSON.parse(m[1] ?? '{}') as Record<string, unknown>);
    expect(blocks.map((b) => b['@type'])).toEqual(['Organization', 'WebSite', 'FAQPage']);
    expect(blocks[0]).toMatchObject({ name: 'Emanet', legalName: '2earl Teknoloji A.Ş.' });
    const faq = blocks[2]?.mainEntity as { name: string; acceptedAnswer: { text: string } }[];
    expect(faq.length).toBeGreaterThan(3);
    expect(html).toContain(faq[0]?.name ?? 'missing');
    await core().testSet(null);
    const pending = await (await get('/')).text();
    expect(pending).toContain('"@type":"FAQPage","url":"https://emanet.dev/","inLanguage":"tr"');
    expect(pending).not.toContain('legalName');
  });

  it('names 2earl’s company in the privacy notice, the terms and the imprint', async () => {
    for (const path of ['/gizlilik', '/kullanim-sartlari', '/kunye', '/kvkk-basvuru']) {
      const html = await (await get(path)).text();
      expect(html, path).toContain('2earl Teknoloji A.Ş.');
    }
    const privacy = await (await get('/gizlilik')).text();
    for (const words of [
      'KVKK',
      'Veri sorumlusu',
      'm. 11',
      'standart sözleşme',
      'otuz gün',
      'Kişisel Verileri Koruma Kurulu',
      // What the field app collects and keeps must be written here too.
      'adli sicil',
      'Verilerim',
      'şifrelenmiş ve erişimi kısıtlanmış',
    ]) {
      expect(privacy).toContain(words);
    }
  });

  it('says on every page that Emanet is a preview, and marks the legal texts as drafts', async () => {
    for (const path of ['/', '/en', '/gizlilik', '/kunye', '/giris', '/nowhere']) {
      const html = await (await get(path)).text();
      expect(html, path).toContain('class="preview"');
    }
    expect(await (await get('/')).text()).toContain('Emanet henüz hizmet vermiyor');
    expect(await (await get('/en')).text()).toContain('does not provide its service yet');
    const privacy = await (await get('/gizlilik')).text();
    expect(privacy).toContain('<span class="draft">Taslak</span>');
    expect(privacy).toContain('Bu metin taslaktır ve yürürlükte değildir');
  });

  it('drops the preview marks once Emanet is live', async () => {
    await core().testPreview(false);
    for (const path of ['/', '/gizlilik']) {
      const html = await (await get(path)).text();
      expect(html, path).not.toContain('class="preview"');
      expect(html, path).not.toContain('class="draft"');
    }
  });

  it('says plainly when the company details aren’t set yet', async () => {
    await core().testSet(null);
    const html = await (await get('/kunye')).text();
    expect(html).toContain('[2earl şirket unvanı]');
    expect(html).toContain('Şirket bilgileri yakında');
  });

  it('escapes company details', async () => {
    await core().testSet({
      name: '<script>alert(1)</script>',
      address: 'a',
      taxOffice: 'b',
      vkn: 'c',
      mersis: 'd',
      kep: 'e',
      email: 'f',
    });
    for (const path of ['/gizlilik', '/kunye', '/']) {
      const html = await (await get(path)).text();
      expect(html, path).not.toContain('<script>alert');
      expect(html, path).toContain('&lt;script&gt;');
    }
  });

  it('serves the cookie policy, the application form and the small files', async () => {
    expect(await (await get('/cerezler')).text()).toContain('__Host-session');
    const form = await get('/kvkk-basvuru-formu.txt');
    expect(form.headers.get('Content-Disposition')).toContain('attachment');
    expect(await form.text()).toContain('BAŞVURU FORMU');
    expect(await (await get('/robots.txt')).text()).toContain(
      'Sitemap: https://emanet.dev/sitemap.xml',
    );
    expect(await (await get('/sitemap.xml')).text()).toContain(
      '<loc>https://emanet.dev/gizlilik</loc>',
    );
    expect(await (await get('/.well-known/security.txt')).text()).toContain(
      'mailto:iletisim@emanet.dev',
    );
    expect(await (await get('/healthz')).json()).toEqual({ status: 'ok' });
    expect((await get('/site.css')).status).toBe(200);
    expect((await get('/privacy')).headers.get('Location')).toBe('/gizlilik');
    expect((await get('/nope')).status).toBe(404);
  });

  it('points x-default to the Turkish counterpart of each bilingual page and declares light/dark theme-color', async () => {
    const giris = await (await get('/giris')).text();
    const login = await (await get('/en/login')).text();
    expect(giris).toContain('hreflang="x-default" href="https://emanet.dev/giris"');
    expect(login).toContain('hreflang="x-default" href="https://emanet.dev/giris"');
    expect(giris).toContain('name="theme-color" media="(prefers-color-scheme: light)"');
    expect(giris).toContain('name="theme-color" media="(prefers-color-scheme: dark)"');
    expect(giris).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(login).toContain('<meta name="robots" content="noindex, nofollow">');
  });

  it('gives legal pages structured data, accessible table regions, TOC and legal navigation', async () => {
    const html = await (await get('/gizlilik')).text();
    const blocks = [
      ...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g),
    ].map((m) => JSON.parse(m[1] ?? '{}') as Record<string, unknown>);
    expect(blocks.map((b) => b['@type'])).toEqual(['WebPage', 'BreadcrumbList']);
    expect(html).toContain('role="region" aria-labelledby="b2-h"');
    expect(html).toContain('class="toc" aria-label="İçindekiler"');
    expect(html).toContain('class="legal-nav"');
    expect(html).toContain('<a href="/gizlilik" aria-current="page">');
    expect((await get('/kvkk')).headers.get('Location')).toBe('/kvkk-basvuru');
  });

  it('renders bilingual noindex 404 pages without canonical or inline styles', async () => {
    const tr404 = await get('/nope');
    expect(tr404.status).toBe(404);
    expect(tr404.headers.get('Cache-Control')).toBe('no-store');
    const trHtml = await tr404.text();
    expect(trHtml).toContain('<html lang="tr">');
    expect(trHtml).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(trHtml).not.toContain('<link rel="canonical"');
    expect(trHtml).not.toContain(' style="');

    const en404 = await get('/en/missing');
    expect(en404.status).toBe(404);
    const enHtml = await en404.text();
    expect(enHtml).toContain('<html lang="en">');
    expect(enHtml).toContain('This page does not exist.');
    expect(enHtml).toContain('href="/en"');
  });
});
