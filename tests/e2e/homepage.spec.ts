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
  for (const t of TITLES) await expect(page.getByText(t, { exact: false }).first()).toBeAttached()
  for (const id of ['archive', 'learning', 'community', 'join'])
    await expect(page.locator(`#${id}`)).toBeAttached()
  await expect(page.locator('header')).toBeVisible()
  await expect(page.locator('footer')).toBeVisible()
})

test('noindex meta and canonical', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://essexfr.org/')
})

test('hero: no visible play/pause button, dots work, auto-advances, pauses on hover', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: /^(play|pause)/i })).toHaveCount(0)
  await expect(page.locator('[data-pause]')).toHaveCount(0)
  const dots = page.locator('[data-dot]')
  await expect(dots).toHaveCount(4)
  const active = () => page.locator('[data-slide].active figcaption').innerText()
  const first = await active()
  await dots.nth(2).click()
  await expect.poll(active).not.toBe(first)
  // hover pauses auto-advance
  const before = await active()
  await page.locator('[data-hero]').hover()
  await page.waitForTimeout(4600)
  expect(await active()).toBe(before)
  // move away: auto-advance resumes
  await page.mouse.move(0, 0)
  await expect.poll(active, { timeout: 6000 }).not.toBe(before)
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
  const imgs = page.locator('[data-slide] img')
  await expect(imgs).toHaveCount(4)
  for (let i = 0; i < 4; i++) {
    const src = await imgs.nth(i).getAttribute('src')
    expect(src).toContain('public-media.essexfr.org/media/staging/astro-public/')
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

test('reduced motion: hero static, titles visible', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  await page.route('**staging.essexfr.org**', (r) => r.abort())
  await page.goto('http://127.0.0.1:4321/')
  const caption = () => page.locator('[data-slide].active figcaption').innerText()
  const before = await caption()
  await page.waitForTimeout(4600)
  expect(await caption()).toBe(before)
  await expect(page.getByText('History, sharpened by research.').first()).toBeVisible()
  await ctx.close()
})

test('no horizontal overflow', async ({ page }) => {
  await page.goto('/')
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(1)
})
