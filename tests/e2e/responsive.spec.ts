import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route('**staging.essexfr.org**', (r) => r.abort())
})

test('responsive layout at this viewport', async ({ page }, testInfo) => {
  await page.goto('/')
  await page.waitForTimeout(2800)
  const vw = page.viewportSize()!.width
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(1)
  await expect(page.locator('nav.site-nav')).toBeVisible()
  await expect(page.locator('nav.site-nav > a')).toHaveCount(7)
  const heroBox = await page.locator('.hero').boundingBox()
  expect(heroBox!.width).toBeLessThanOrEqual(vw + 1)
  const h1Size = await page.locator('h1').evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
  const h2Size = await page.locator('h2').first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
  if (vw <= 760) {
    // Titles scale down materially on mobile, balanced wrapping.
    expect(h1Size).toBeLessThanOrEqual(38)
    expect(h2Size).toBeLessThanOrEqual(30)
    const wrap = await page.locator('h1').evaluate((el) => getComputedStyle(el).textWrap)
    expect(wrap).toContain('balance')
  } else if (vw >= 1440) {
    expect(h1Size).toBe(76)
    expect(h2Size).toBe(56)
  }
  expect(h1Size).toBeGreaterThanOrEqual(28)
  // Every image fits the viewport and hero cards scale with it:
  // mobile rendered width << tablet << desktop.
  const widths = await page.evaluate(() =>
    Object.fromEntries(
      ['hero-map', 'hero-church', 'hero-will', 'hero-photo'].map((c) => [
        c,
        document.querySelector('.' + c)!.getBoundingClientRect().width,
      ]),
    ),
  )
  const expected: Record<string, [number, number]> =
    vw <= 760
      ? { 'hero-map': [80, 125], 'hero-church': [50, 85], 'hero-will': [70, 110], 'hero-photo': [42, 75] }
      : vw <= 1100
        ? { 'hero-map': [130, 185], 'hero-church': [70, 100], 'hero-will': [105, 150], 'hero-photo': [65, 95] }
        : { 'hero-map': [200, 235], 'hero-church': [100, 125], 'hero-will': [155, 190], 'hero-photo': [92, 118] }
  for (const [cls, [lo, hi]] of Object.entries(expected)) {
    expect(widths[cls], cls).toBeGreaterThanOrEqual(lo)
    expect(widths[cls], cls).toBeLessThanOrEqual(hi)
    expect(widths[cls]).toBeLessThan(vw)
  }
  const imgOverflow = await page.evaluate(() =>
    [...document.images].every((i) => i.getBoundingClientRect().width <= innerWidth + 1),
  )
  expect(imgOverflow).toBe(true)
  // Hero cards must not cover headline glyphs or the search box:
  // their visible (on-screen) part stays in the outer 18% on mobile.
  if (vw <= 760) {
    const overlap = await page.evaluate(() => {
      const search = document.querySelector('.hero .search')!.getBoundingClientRect()
      return [...document.querySelectorAll('.piece')].map((p) => {
        const r = p.getBoundingClientRect()
        const visibleLeft = Math.max(r.left, 0)
        const visibleRight = Math.min(r.right, innerWidth)
        const inSafeBand = visibleRight <= innerWidth * 0.2 || visibleLeft >= innerWidth * 0.8
        const hitsSearch = r.bottom > search.top && r.top < search.bottom && visibleRight > search.left && visibleLeft < search.right
        return { inSafeBand, hitsSearch }
      })
    })
    for (const o of overlap) {
      expect(o.inSafeBand).toBe(true)
      expect(o.hitsSearch).toBe(false)
    }
    // Mobile downloads the small variant, not the desktop file.
    const currentSrc = await page.locator('.hero-map img').evaluate((el) => (el as HTMLImageElement).currentSrc)
    expect(currentSrc).toMatch(/hero-map-(240|480)\.webp/)
  }
  const searchBox = await page.getByRole('button', { name: 'Search' }).boundingBox()
  expect(searchBox!.height).toBeGreaterThanOrEqual(40)
  await page.screenshot({ path: `tests/screenshots/home-${testInfo.project.name}.png` })
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 120))
    }
    scrollTo(0, 0)
  })
  await page.waitForTimeout(600)
  await page.screenshot({ path: `tests/screenshots/home-${testInfo.project.name}-full.png`, fullPage: true })
})
