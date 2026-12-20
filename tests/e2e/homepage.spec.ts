import { test, expect } from '@playwright/test'

const TITLES = [
  'History, sharpened by research.',
  'Where researchers are looking now.',
  'Stories the records were hiding.',
  'An archive built by researchers.',
  'The conversation everyone is joining.',
  'Researchers making discoveries now.',
  'Your ancestors are waiting to be found.',
  'Talk to the archive.',
]

test.beforeEach(async ({ page }) => {
  const errors: string[] = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('pageerror', (e) => errors.push(String(e)))
  ;(page as any).__errors = errors
  // Block live aggregate fetch + external nav targets; keep R2 images.
  await page.route('**staging.essexfr.org**', (r) => r.abort())
})

test.afterEach(async ({ page }) => {
  const errors = ((page as any).__errors as string[]).filter(
    (e) => !/Failed to load resource|net::ERR_FAILED|favicon/i.test(e),
  )
  expect(errors, `console/page errors: ${errors.join(' | ')}`).toEqual([])
})

test('renders all sections, titles and anchors', async ({ page }) => {
  await page.goto('/')
  for (const t of TITLES) await expect(page.getByRole('heading', { name: t })).toBeAttached()
  for (const id of ['archive', 'learning', 'community', 'join'])
    await expect(page.locator(`#${id}`)).toBeAttached()
  await expect(page.locator('nav.site-nav')).toBeVisible()
  await expect(page.locator('footer')).toBeVisible()
})

test('noindex meta and canonical', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://essexfr.org/')
})

test('hero matches mockup: floating cards, no slideshow frame/dots/caption/play', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: /^(play|pause)/i })).toHaveCount(0)
  await expect(page.locator('[data-slide],[data-dot],.hero-frame,.slideshow')).toHaveCount(0)
  await expect(page.locator('.hero .piece')).toHaveCount(4)
  for (const cls of ['hero-map', 'hero-church', 'hero-will', 'hero-photo'])
    await expect(page.locator(`.piece.${cls} img`)).toBeAttached()
  // kicker is normal case burgundy, headline wraps two lines, blue links above search
  const kicker = page.locator('.hero .kicker')
  await expect(kicker).toHaveText('Essex Family Research')
  expect(await kicker.evaluate((el) => getComputedStyle(el).textTransform)).toBe('none')
  const linksBox = await page.locator('.hero .links').boundingBox()
  const searchBox = await page.locator('.hero .search').boundingBox()
  expect(linksBox!.y).toBeLessThan(searchBox!.y)
  const linkColor = await page.locator('.hero .links a').first().evaluate((el) => getComputedStyle(el).color)
  expect(linkColor).toBe('rgb(0, 102, 204)')
  await expect(page.locator('.hero .search input')).toHaveAttribute('placeholder', /Search a surname, parish or place/)
  // search button inside the pill
  const btn = await page.locator('.hero .search button').boundingBox()
  expect(btn!.x + btn!.width).toBeLessThanOrEqual(searchBox!.x + searchBox!.width)
})

test('mockup animations: float, per-char titles, reveal on scroll', async ({ page }) => {
  await page.goto('/')
  const anim = (sel: string) => page.locator(sel).first().evaluate((el) => {
    const cs = getComputedStyle(el)
    return { name: cs.animationName, duration: cs.animationDuration, iteration: cs.animationIterationCount }
  })
  expect((await anim('.hero-map')).name).toContain('floatA')
  expect((await anim('.hero-map')).duration).toContain('8s')
  expect((await anim('.hero-will')).name).toContain('floatB')
  expect((await anim('.hero-will')).name).toContain('flipIn')
  // hero title chars animate with mockup stagger
  await page.waitForTimeout(400)
  const ch = await page.locator('h1.anim .ch').nth(3).evaluate((el) => {
    const cs = getComputedStyle(el)
    return { name: cs.animationName, duration: cs.animationDuration, delay: cs.animationDelay }
  })
  expect(ch.name).toBe('chSides')
  expect(ch.duration).toBe('1.15s')
  expect(ch.delay).toBe('0.165s')
  // distinct variants across sections
  const variants = await page.locator('.anim').evaluateAll((els) => els.map((e) => e.getAttribute('data-anim')))
  expect(new Set(variants).size).toBeGreaterThanOrEqual(4)
  // reveal: blog section gains .in when scrolled into view, ends visible
  await page.locator('#blog').scrollIntoViewIfNeeded()
  await expect(page.locator('#blog')).toHaveClass(/in/)
  await expect.poll(() => page.locator('#blog').evaluate((el) => getComputedStyle(el).opacity)).toBe('1')
})

test('search form targets production search', async ({ page }) => {
  await page.goto('/')
  const form = page.locator('form[role="search"]')
  await expect(form).toHaveAttribute('action', 'https://essexfr.org/search')
  await expect(form).toHaveAttribute('method', /get/i)
  await expect(form.locator('input[name="q"]')).toHaveAttribute('minlength', '2')
})

test('R2 hero images load', async ({ page }) => {
  await page.goto('/')
  const imgs = page.locator('.hero .piece img')
  await expect(imgs).toHaveCount(4)
  for (let i = 0; i < 4; i++) {
    const src = await imgs.nth(i).getAttribute('src')
    expect(src).toContain('public-media.essexfr.org/media/staging/astro-public/home/hero-')
  }
  await expect
    .poll(() => imgs.first().evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
    .toBe(true)
})

test('dynamic sections render from fixture data', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[data-agg-card]').first()).toBeAttached()
  await expect(page.getByText('Map of the Week').first()).toBeAttached()
  await expect(page.getByText('Will of the Week').first()).toBeAttached()
})

test('reduced motion: animations off, content visible', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  await page.route('**staging.essexfr.org**', (r) => r.abort())
  await page.goto('http://127.0.0.1:4321/')
  const name = await page.locator('.hero-map').evaluate((el) => getComputedStyle(el).animationName)
  expect(name).toBe('none')
  await expect(page.locator('h1')).toBeVisible()
  await expect(page.locator('#blog')).toHaveCSS('opacity', '1')
  await ctx.close()
})

test('no horizontal overflow', async ({ page }) => {
  await page.goto('/')
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(1)
})
