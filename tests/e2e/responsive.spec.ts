import { test, expect } from '@playwright/test'

// Responsive behaviour of the approved homepage mockup across the three
// Playwright projects (desktop 1440 · tablet 820 · mobile 390): title scale,
// layout fit, touch targets, drawer vs desktop nav, screenshots.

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
  await expect(page.locator('header.site-header')).toBeVisible()
  // v11: one shared menubar — nav (Home/Collections/Learning/Mysteries/
  // Community) + guest account (Sign in + Create account) at every viewport;
  // the mobile panel carries the full menu incl. auth links.
  const nav = page.locator('header.site-header nav[aria-label="Main"]')
  await expect(nav.locator('a')).toHaveCount(3)
  await expect(nav.locator('button[data-menu]')).toHaveCount(2)
  await expect(page.locator('header.site-header .account a')).toHaveCount(2)
  await expect(page.locator('#mega-mobile a')).toHaveCount(10)
  const heroBox = await page.locator('.hero').boundingBox()
  expect(heroBox!.width).toBeLessThanOrEqual(vw + 1)
  const h1Size = await page
    .locator('h1')
    .evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
  const h2Size = await page
    .locator('h2')
    .first()
    .evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
  if (vw <= 760) {
    // Titles scale down materially on mobile, balanced wrapping (mockup: h1
    // clamp(34px,8.4vw,38px); family h2 serif clamp(30px,3.6vw,44px)).
    expect(h1Size).toBeLessThanOrEqual(38)
    expect(h2Size).toBeLessThanOrEqual(32)
    const wrap = await page.locator('h1').evaluate((el) => getComputedStyle(el).textWrap)
    expect(wrap).toContain('balance')
  } else if (vw >= 1440) {
    expect(h1Size).toBe(68)
    expect(h2Size).toBe(44)
  } else {
    // tablet: in-between scale
    expect(h1Size).toBeGreaterThanOrEqual(40)
    expect(h1Size).toBeLessThan(68)
    expect(h2Size).toBeGreaterThanOrEqual(28)
    expect(h2Size).toBeLessThanOrEqual(44)
  }
  expect(h1Size).toBeGreaterThanOrEqual(28)
  // Every image fits the viewport visually. An image may be wider than the
  // viewport only while a transform animation (Ken Burns) is running inside
  // an ancestor that clips it (e.g. .pillar with overflow:hidden); the
  // document must still have no horizontal scroll (asserted above) and the
  // clipping ancestor itself must fit. This checks visual overflow without
  // depending on animation timing or weakening the layout assertion.
  const imgOverflow = await page.evaluate(() => {
    const clipsOverflowX = (el: Element): boolean => {
      const x = getComputedStyle(el).overflowX
      if (x === 'hidden' || x === 'clip') return true
      // An auto/scroll ancestor is only a clip when it has no horizontal scroll.
      return (x === 'auto' || x === 'scroll') && el.scrollWidth <= el.clientWidth + 1
    }
    return [...document.images].every((img) => {
      const rect = img.getBoundingClientRect()
      if (rect.width <= innerWidth + 1) return true
      // Fixed-position elements are not clipped by ancestor overflow.
      if (getComputedStyle(img).position === 'fixed') return false
      let clip = img.parentElement
      while (
        clip &&
        clip !== document.body &&
        clip !== document.documentElement &&
        !clipsOverflowX(clip)
      ) {
        clip = clip.parentElement
      }
      // The document body/root overflow-x: clip is not a substitute for an
      // actual visual card/container clip: an oversized image elsewhere must fail.
      if (!clip || clip === document.body || clip === document.documentElement) return false
      const clipRect = clip.getBoundingClientRect()
      return clipRect.left >= -1 && clipRect.right <= innerWidth + 1
    })
  })
  expect(imgOverflow).toBe(true)
  // Hero: video stays inside the hero frame; copy column never wider than hero
  const fits = await page.evaluate(() => {
    const hero = document.querySelector('.hero')!.getBoundingClientRect()
    const video = document.querySelector('.hero-bg-video')!.getBoundingClientRect()
    const copy = document.querySelector('.hero-copy')!.getBoundingClientRect()
    return {
      videoInside: video.width <= hero.width + 1 && video.height <= hero.height + 1,
      copyInside: copy.width <= hero.width + 1 && copy.right <= hero.right + 1,
    }
  })
  expect(fits.videoInside).toBe(true)
  expect(fits.copyInside).toBe(true)
  // Bento card heights: wide card >= pair cards, mockup minimums honoured
  const heights = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('.pillar')].map(
      (c) => c.getBoundingClientRect().height,
    )
    return { first: cards[0], pair: cards[1] }
  })
  if (vw <= 760) {
    expect(heights.first).toBeGreaterThanOrEqual(315)
  } else if (vw >= 1440) {
    expect(heights.first).toBeGreaterThanOrEqual(355)
    expect(heights.pair).toBeGreaterThanOrEqual(345)
  }
  // Search button is a comfortable touch target
  const searchBox = await page.getByRole('button', { name: 'Search' }).boundingBox()
  expect(searchBox!.height).toBeGreaterThanOrEqual(40)
  // Drawer vs desktop nav
  if (vw <= 760) {
    await expect(page.locator('.site-header .burger')).toBeVisible()
    await expect(nav).toBeHidden()
  } else {
    await expect(page.locator('.site-header .burger')).toBeHidden()
    await expect(nav).toBeVisible()
  }
  await page.screenshot({ path: `tests/screenshots/home-${testInfo.project.name}.png` })
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 120))
    }
    scrollTo(0, 0)
  })
  await page.waitForTimeout(600)
  await page.screenshot({
    path: `tests/screenshots/home-${testInfo.project.name}-full.png`,
    fullPage: true,
  })
})
