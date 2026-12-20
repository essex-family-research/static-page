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
  await expect(page.locator('header nav')).toBeVisible()
  await expect(page.locator('header nav ul a')).toHaveCount(6)
  const heroBox = await page.locator('[data-hero]').boundingBox()
  expect(heroBox!.width).toBeLessThanOrEqual(vw)
  const h1Size = await page.locator('h1').evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
  expect(h1Size).toBeGreaterThanOrEqual(28)
  const dotBox = await page.locator('[data-dot]').first().boundingBox()
  expect(Math.max(dotBox!.width, dotBox!.height)).toBeGreaterThanOrEqual(24)
  const searchBox = await page.getByRole('button', { name: 'Search' }).boundingBox()
  expect(searchBox!.height).toBeGreaterThanOrEqual(40)
  await page.screenshot({ path: `tests/screenshots/home-${testInfo.project.name}.png` })
})
