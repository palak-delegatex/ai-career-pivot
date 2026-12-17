import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const base = process.env.GUIDE_TEST_BASE ?? 'http://localhost:3132';
const slug = 'how-to-pivot-into-ai-career-without-starting-over-2026';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
fs.mkdirSync('/tmp/aic1320-qa', { recursive: true });
try {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const locale of ['', '/es', '/hi', '/pt-BR', '/fr', '/de', '/ja']) {
      await page.context().clearCookies();
      const path = `${locale}/blog/${slug}`;
      assert.equal((await page.goto(base + path)).status(), 200);
      await page.locator('#blog-article').waitFor();
      assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://ai-career-pivot.com' + path);
      assert.equal(await page.locator('meta[name="robots"][content*="noindex"]').count(), 0);
      const schemas = await page.locator('script[type="application/ld+json"]').evaluateAll(nodes => nodes.flatMap(n => JSON.parse(n.textContent)));
      const article = schemas.find(s => s['@type'] === 'Article');
      assert.equal(article.url, 'https://ai-career-pivot.com' + path);
      assert.equal(article.datePublished, '2026-10-13');
      assert.equal(article.dateModified, '2026-10-13');
      assert.equal(article.headline, await page.locator('h1').textContent());
      const faq = schemas.find(s => s['@type'] === 'FAQPage');
      assert.equal(faq.mainEntity.length, 5);
      const body = await page.locator('#blog-article').innerText();
      for (const q of faq.mainEntity) { assert.ok(body.includes(q.name)); assert.ok(body.includes(q.acceptedAnswer.text)); }
      assert.ok(schemas.some(s => s['@type'] === 'BreadcrumbList'));
      assert.equal(await page.locator('#blog-article table tbody tr').count(), 8);
      const cta = page.getByRole('link', { name: 'Map my transferable skills', exact: true });
      assert.equal(await cta.getAttribute('href'), `${locale}/free?utm_source=blog&utm_medium=organic&utm_campaign=ai_pivot_without_starting_over_2026`);
      await cta.focus(); assert.equal(await cta.evaluate(el => el === document.activeElement), true);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (locale) assert.ok(await page.getByText('This guide is available in English.', { exact: false }).isVisible());
      if (!locale) await page.screenshot({ path: `/tmp/aic1320-qa/article-${width}.png`, fullPage: true });
      assert.equal((await page.request.get(base + await cta.getAttribute('href'))).status(), 200);
    }
    await page.context().clearCookies();
    await page.goto(base);
    const card = page.getByRole('region', { name: 'Featured career guide' });
    assert.equal(await card.count(), 1);
    const link = card.getByRole('link');
    assert.equal(await link.getAttribute('href'), `/blog/${slug}`);
    assert.equal(await card.getByText('2026 CAREER GUIDE', { exact: true }).count(), 1);
    await link.focus(); await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab');
    assert.equal(await link.evaluate(el => el === document.activeElement), true);
    await card.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `/tmp/aic1320-qa/home-${width}.png` });
    await page.keyboard.press('Enter'); await page.waitForURL(`**/blog/${slug}`);
  }
  const sitemap = await (await page.request.get(base + '/sitemap.xml')).text();
  assert.ok(sitemap.includes('/blog/' + slug));
  assert.equal((await page.request.get(base + '/blog/how-to-pivot-from-accounting-to-ai-2026')).status(), 200);
  assert.deepEqual(errors, []);
  console.log('PASS: 14 responsive/locale article checks, structured data, FAQ parity, CTA routes, sitemap, archive, one featured card, keyboard activation, no browser exceptions.');
} finally { await browser.close(); }
