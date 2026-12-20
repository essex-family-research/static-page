import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.beforeEach(async ({ page }) => {
  await page.route('**staging.essexfr.org**', (r) => r.abort())
})

test('learning index lists 15 articles across 3 sections', async ({ page }) => {
  await page.goto('/learning/')
  await expect(page.getByRole('heading', { name: /Guides that turn records/ })).toBeAttached()
  for (const label of ['Library of Nonconformity', 'Research Strategies', 'Surnames'])
    await expect(page.locator(`section[aria-label="${label}"]`)).toBeAttached()
  await expect(page.locator('.learn-card')).toHaveCount(15)
  await expect(page.locator('a[href="/learning/acts-of-parliament/"]').first()).toBeAttached()
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://essexfr.org/learning/')
  // menubar Learning/Mysteries are internal now
  await expect(page.locator('nav.site-nav a[href="/learning/"]')).toBeAttached()
  await expect(page.locator('nav.site-nav a[href="/mysteries/"]')).toBeAttached()
})

test('article renders body, figures, references and OG tags', async ({ page }) => {
  await page.goto('/learning/catholic-history/')
  await expect(page.locator('h1')).toContainText('Catholic History in Essex')
  await expect(page.locator('.article-body p').first()).toBeAttached()
  await expect(page.locator('.article .fig img').first()).toBeAttached()
  await expect(page.locator('.references li').first()).toBeAttached()
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article')
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
    'content', 'https://essexfr.org/learning/catholic-history/')
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content', /public-media\.essexfr\.org\/media\/staging\/astro-public\/learning\/.+\.webp$/)
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image')
  // internal cross-link rewritten
  await expect(page.locator('.article-body a[href="/learning/acts-of-parliament/"]').first()).toBeAttached()
  // first image actually loads from R2
  await expect.poll(() =>
    page.locator('.article .fig img').first().evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0),
  ).toBe(true)
})

test('acts of parliament page is flagged and sourced', async ({ page }) => {
  await page.goto('/learning/acts-of-parliament/')
  await expect(page.locator('h1')).toContainText('Acts of Parliament')
  await expect(page.locator('.source-note')).toContainText('Payload CMS')
  await expect(page.locator('.fig-pair img')).toHaveCount(4)
})

test('surname article renders table and pie chart', async ({ page }) => {
  await page.goto('/learning/geography-of-the-wiffen-surname/')
  await expect(page.locator('table').first()).toBeAttached()
  await expect(page.locator('.pie')).toBeAttached()
  await expect(page.locator('.pie-legend li').first()).toContainText('Essex')
})

test('mysteries page renders cases, generations and downloads', async ({ page }) => {
  await page.goto('/mysteries/')
  await expect(page.locator('h1')).toHaveAttribute('aria-label', 'Questions Without Answers, Not Yet')
  await expect(page.locator('.case')).toHaveCount(5)
  await expect(page.locator('.gen-card')).toHaveCount(4)
  await expect(page.getByText('The Little Black Book').first()).toBeAttached()
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://essexfr.org/mysteries/')
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /^https:\/\//)
})

test('sitemap and content manifest are emitted', async ({ page }) => {
  const sitemap = await page.request.get('/sitemap.xml')
  expect(sitemap.ok()).toBe(true)
  const xml = await sitemap.text()
  expect(xml).toContain('https://essexfr.org/learning/catholic-history/')
  expect(xml).toContain('https://essexfr.org/mysteries/')
  const manifestRes = await page.request.get('/content-manifest.json')
  expect(manifestRes.ok()).toBe(true)
  const manifest = await manifestRes.json()
  expect(manifest.schemaVersion).toBe(1)
  expect(manifest.items).toHaveLength(17)
})

for (const path of ['/learning/', '/learning/petre-family/', '/mysteries/']) {
  test(`no horizontal overflow + images fit viewport: ${path}`, async ({ page }) => {
    await page.goto(path)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    const imgOverflow = await page.evaluate(() =>
      [...document.images].every((i) => i.getBoundingClientRect().width <= innerWidth + 1))
    expect(imgOverflow).toBe(true)
    expect(await page.locator('img:not([alt])').count()).toBe(0)
    await expect(page.locator('h1')).toHaveCount(1)
  })
}

test('accessibility: no serious/critical axe violations on learning + mysteries', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const path of ['/learning/', '/learning/catholic-parishes/', '/mysteries/']) {
    await page.goto(path)
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 700) {
        scrollTo(0, y); await new Promise((r) => setTimeout(r, 60))
      }
      scrollTo(0, 0)
    })
    await page.waitForTimeout(300)
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    const bad = results.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))
    expect(bad.map((v) => `${path} ${v.id}: ${v.help}`)).toEqual([])
  }
})
