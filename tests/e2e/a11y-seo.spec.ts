import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.beforeEach(async ({ page }) => {
  await page.route('**staging.essexfr.org**', (r) => r.abort())
})

test('accessibility: no serious/critical axe violations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)) } scrollTo(0, 0) })
  await page.waitForTimeout(400)
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  const bad = results.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))
  expect(bad.map((v) => `${v.id}: ${v.help}`)).toEqual([])
})

test('accessibility basics: lang, alt text, labels, heading order', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  expect(await page.locator('img:not([alt])').count()).toBe(0)
  await expect(page.locator('h1')).toHaveCount(1)
  await expect(page.locator('label[for="q"]')).toBeAttached()
})

test('SEO basics', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/Essex Family Research/)
  const desc = await page.locator('meta[name="description"]').getAttribute('content')
  expect(desc && desc.length).toBeGreaterThan(50)
  await expect(page.locator('meta[property="og:title"]')).toBeAttached()
  await expect(page.locator('meta[property="og:description"]')).toBeAttached()
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /^https:\/\/public-media\.essexfr\.org\/.+\.jpg$/)
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', 'https://essexfr.org/')
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website')
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image')
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', /^https:\/\//)
  await expect(page.locator('meta[name="twitter:description"]')).toBeAttached()
  await expect(page.locator('meta[name="viewport"]')).toBeAttached()
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
})
