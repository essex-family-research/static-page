import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route('**staging.essexfr.org**', (r) => r.abort())
})

test('responsive layout at this viewport', async ({ page }, testInfo) => {
  await page.goto('/')
  const vw = page.viewportSize()!.width
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(1)
  await expect(page.locator('nav.site-nav')).toBeVisible()
  await expect(page.locator('nav.site-nav > a')).toHaveCount(7)
  const heroBox = await page.locator('.hero').boundingBox()
  expect(heroBox!.width).toBeLessThanOrEqual(vw + 1)
  // floating cards: church/photo hidden on mobile per mockup
  if (vw <= 760) {
    await expect(page.locator('.hero-church')).toBeHidden()
    await expect(page.locator('.hero-photo')).toBeHidden()
  }
  const h1Size = await page.locator('h1').evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
  expect(h1Size).toBeGreaterThanOrEqual(28)
  const searchBox = await page.getByRole('button', { name: 'Search' }).boundingBox()
  expect(searchBox!.height).toBeGreaterThanOrEqual(40)
  await page.screenshot({ path: `tests/screenshots/home-${testInfo.project.name}.png` })
})
