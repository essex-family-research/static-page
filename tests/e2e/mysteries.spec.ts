import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.beforeEach(async ({ page }) => {
  await page.route('**staging.essexfr.org**', (r) => r.abort())
})

const SECTION_COLORS: [string, string][] = [
  ['.m-hero', 'rgb(251, 251, 253)'],
  ['.m-districts', 'rgb(233, 235, 239)'],
  ['.m-parish', 'rgb(244, 240, 233)'],
  ['.m-reference', 'rgb(232, 227, 223)'],
  ['.m-reports', 'rgb(240, 241, 243)'],
]

test('mysteries v43: exactly 5 sections, headings and flat v43 backgrounds', async ({ page }) => {
  await page.goto('/mysteries/')
  await expect(page.locator('div.mysteries-page > section.m-sec')).toHaveCount(5)
  await expect(page.locator('h1')).toHaveText('Mysteries')
  await expect(page.locator('#districts')).toHaveText('Districts Where Most Wood Families Lived')
  await expect(page.locator('#parish-tools')).toHaveText('Parish Research Tools')
  await expect(page.locator('#reference')).toHaveText('Reference Family Tree')
  await expect(page.locator('#reports')).toHaveText('Reports about the Wood family of Hutton')
  for (const [sel, color] of SECTION_COLORS) {
    const bg = await page.locator(sel).evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(bg, sel).toBe(color)
  }
  // flat sections: no border lines between them
  for (const [sel] of SECTION_COLORS) {
    const borders = await page.locator(sel).evaluate((el) => {
      const cs = getComputedStyle(el)
      return [cs.borderTopWidth, cs.borderBottomWidth].join()
    })
    expect(borders, sel).toBe('0px,0px')
  }
})

test('mysteries v43: hero — breadcrumb, R2 hero image, ON THIS PAGE toc, padding', async ({ page }) => {
  await page.goto('/mysteries/')
  await expect(page.locator('nav[aria-label="Breadcrumb"]')).toContainText('Mysteries')
  const heroImg = page.locator('.m-hero-figure img')
  await expect(heroImg).toHaveAttribute(
    'src', 'https://public-media.essexfr.org/media/astro-public/home/mysteries-hero.webp')
  await expect(heroImg).toHaveAttribute('alt', 'Mysteries')
  await expect
    .poll(() => heroImg.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
    .toBe(true)
  const toc = page.locator('nav.toc')
  await expect(toc.locator('span')).toHaveText('On this page')
  await expect(toc.locator('li')).toHaveCount(4)
  await expect(toc.locator('a')).toHaveText([
    'Mystery Reports explained', 'Core Districts explained',
    'Reference Tree explained', 'Downloads explained'])
  for (const href of ['#reports', '#districts', '#reference', '#downloads'])
    await expect(toc.locator(`a[href="${href}"]`)).toHaveCount(1)
  // hero top padding 26px; equal section padding top/bottom
  await expect(page.locator('.m-hero')).toHaveCSS('padding-top', '26px')
  for (const [sel] of SECTION_COLORS.slice(1)) {
    const pad = await page.locator(sel).evaluate((el) => {
      const cs = getComputedStyle(el)
      return [cs.paddingTop, cs.paddingBottom].join('|')
    })
    const [top, bottom] = pad.split('|')
    expect(top, sel).toBe(bottom)
    expect(parseFloat(top), sel).toBeGreaterThanOrEqual(56)
  }
  // canonical + OG/Twitter via Base layout
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://essexfr.org/mysteries/')
  await expect(page.locator('meta[property="og:image"]'))
    .toHaveAttribute('content', /public-media\.essexfr\.org\/media\/astro-public\/home\/mysteries-hero\.webp$/)
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image')
})

test('mysteries v43: chart has 21 columns, core colouring and hover/focus popover', async ({ page }) => {
  await page.goto('/mysteries/')
  await expect(page.locator('.vchart .vcol')).toHaveCount(21)
  await expect(page.locator('.vchart .vcol.core')).toHaveCount(4)
  await expect(page.locator('.chart-card h3')).toHaveText('Districts where Wood families resided')
  await expect(page.locator('.chart-legend')).toContainText('Core districts')
  await expect(page.locator('.chart-legend')).toContainText('Other districts')
  await expect(page.locator('.vchart')).toHaveAttribute('role', 'img')
  const first = page.locator('.vcol').first()
  await expect(first).toHaveAttribute('tabindex', '0')
  await expect(first).toHaveAttribute('aria-label', 'Billericay — 19 parishes')
  await expect(first.locator('.vbar')).toHaveCSS('height', /px/)
  // core burgundy vs grey fills
  expect(await first.locator('.vbar').evaluate((el) => getComputedStyle(el).backgroundImage))
    .toContain('linear-gradient')
  expect(await page.locator('.vcol').nth(4).locator('.vbar').evaluate((el) => getComputedStyle(el).backgroundColor))
    .toBe('rgb(199, 199, 204)')
  // hover popover shows name + value
  await first.hover()
  const pop = first.locator('.vpop')
  await expect(pop).toHaveCSS('opacity', '1')
  await expect(pop).toContainText('Billericay')
  await expect(pop).toContainText('19 parishes')
  // keyboard focus shows the popover too
  const last = page.locator('.vcol').last()
  await last.focus()
  await expect(last.locator('.vpop')).toHaveCSS('opacity', '1')
  await expect(last.locator('.vpop')).toContainText('Risbridge')
})

test('mysteries v43: chart popovers stay inside the viewport (incl. edge columns)', async ({ page }) => {
  await page.goto('/mysteries/')
  const vw = page.viewportSize()!.width
  for (const idx of [0, 1, 19, 20]) {
    const col = page.locator('.vcol').nth(idx)
    await col.hover()
    const box = await col.locator('.vpop').boundingBox()
    expect(box, `col ${idx}`).not.toBeNull()
    expect(box!.x, `col ${idx} left`).toBeGreaterThanOrEqual(-1)
    expect(box!.x + box!.width, `col ${idx} right`).toBeLessThanOrEqual(vw + 1)
    await page.mouse.move(0, 0)
  }
})

test('mysteries v43: term/place popovers — dotted underline, first occurrence, card below', async ({ page }) => {
  await page.goto('/mysteries/')
  const terms = page.locator('.mysteries-page .term-link')
  expect(await terms.count()).toBeGreaterThanOrEqual(12)
  const first = terms.first()
  await expect(first).toHaveText('vital records')
  await expect(first).toHaveAttribute('data-pop-eyebrow', 'Term')
  await expect(first).toHaveCSS('text-decoration-style', 'dotted')
  await first.scrollIntoViewIfNeeded()
  const pop = page.locator('#term-popover')
  await expect(pop).toBeHidden()
  await first.hover()
  await expect(pop).toBeVisible()
  await expect(pop.locator('.pop-eyebrow')).toHaveText('Term')
  await expect(pop.locator('.pop-title')).toHaveText('Vital records')
  await expect(pop.locator('.pop-desc')).toContainText('parish register entries')
  // card sits BELOW the term and inside the viewport
  const termBox = await first.boundingBox()
  const popBox = await pop.boundingBox()
  const vw = page.viewportSize()!.width
  expect(popBox!.y).toBeGreaterThanOrEqual(termBox!.y + termBox!.height - 1)
  expect(popBox!.x).toBeGreaterThanOrEqual(-1)
  expect(popBox!.x + popBox!.width).toBeLessThanOrEqual(vw + 1)
  // first occurrence only: each term text appears once
  const texts = await terms.allTextContents()
  expect(new Set(texts).size).toBe(texts.length)
})

test('mysteries v43: image details popover below image (12px gap) + title-only caption', async ({ page }) => {
  await page.goto('/mysteries/')
  const fig = page.locator('[data-hist-fig]').first()
  await fig.scrollIntoViewIfNeeded()
  const details = fig.locator('.fig-details')
  await expect(details).toBeHidden()
  await fig.hover()
  await expect(details).toBeVisible()
  await expect(details.locator('.fig-details-eyebrow')).toHaveText('Image details')
  await expect(details.locator('.fig-details-title')).toHaveText('Wm Wood, age 45')
  await expect(details.locator('.fig-details-context')).toContainText('descendant of the Woods of Hutton')
  await expect(details.locator('.fig-details-source')).toHaveText('Source: Wood Surname of Essex')
  // popover BELOW the image with the mockup's 12px gap
  const wrapBox = await fig.locator('.fig-wrap').boundingBox()
  const detBox = await details.boundingBox()
  expect(detBox!.y - (wrapBox!.y + wrapBox!.height)).toBeGreaterThanOrEqual(10)
  expect(detBox!.y - (wrapBox!.y + wrapBox!.height)).toBeLessThanOrEqual(14)
  // caption on the image is the title only
  await expect(fig.locator('.fig-overlay-title')).toHaveText('Wm Wood, age 45')
  await expect(fig.locator('.fig-overlay')).not.toContainText('Source')
})

test('mysteries v43: parish cards are whole-card links with glass eyebrow and cream CTA', async ({ page }) => {
  await page.goto('/mysteries/')
  const cards = page.locator('a.tool-card')
  await expect(cards).toHaveCount(2)
  await expect(cards.nth(0)).toHaveAttribute('href', 'https://woodsurnameofessex.com/core-parishes/')
  await expect(cards.nth(1)).toHaveAttribute('href', 'https://woodsurnameofessex.com/ring-project/')
  await expect(cards.nth(0).locator('.tool-eyebrow')).toHaveText('71 parishes')
  await expect(cards.nth(1).locator('.tool-eyebrow')).toHaveText('Thorndon Hall')
  await expect(cards.nth(0).locator('.tool-title')).toHaveText('Core Parishes')
  await expect(cards.nth(1).locator('.tool-title')).toHaveText('Ring Project')
  await expect(cards.nth(0).locator('.tool-desc'))
    .toHaveText('Most Wood families lived in 71 parishes across the four core districts of central Essex.')
  await expect(cards.nth(1).locator('.tool-desc'))
    .toHaveText('The proximity and social ties of each parish to Thorndon Hall, seat of Lord Petre.')
  await expect(cards.nth(0).locator('.tool-cta')).toHaveText('Explore Core Parishes ›')
  await expect(cards.nth(1).locator('.tool-cta')).toHaveText('Explore the Ring Project ›')
  // Thorndon card reuses an existing repo asset and it loads
  await expect
    .poll(() => cards.nth(1).locator('img').evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
    .toBe(true)
})

test('mysteries v43: reference section — text, Deep Dive CTA panel and portrait figure', async ({ page }) => {
  await page.goto('/mysteries/')
  const ref = page.locator('.m-reference')
  await expect(ref.locator('.ref-text p').first())
    .toContainText('The Wood family of Hutton and Ingrave was large')
  await expect(ref.locator('.ref-text p').nth(1))
    .toContainText('The Thumbnails and Foundation Reports, which are FREE')
  await expect(ref.locator('.deepdive-cta-kicker')).toHaveText('Deep Dive Reports')
  await expect(ref.locator('.deepdive-cta')).toContainText('Only Research Partners have access')
  await expect(ref.locator('.deepdive-cta-btn'))
    .toHaveText('Become a Research Partner')
  await expect(ref.locator('.deepdive-cta-btn')).toHaveAttribute('href', 'https://essexfr.org/account')
  // text left / portrait right at desktop widths
  if (page.viewportSize()!.width >= 900) {
    const textBox = await ref.locator('.ref-text').boundingBox()
    const figBox = await ref.locator('.m-fig-portrait').boundingBox()
    expect(figBox!.x).toBeGreaterThan(textBox!.x + textBox!.width - 1)
  }
})

test('mysteries v43: reports — one section, 6 white cards, chips, tables, exact download hrefs', async ({ page }) => {
  await page.goto('/mysteries/')
  await expect(page.locator('section.m-reports .report-block')).toHaveCount(6)
  await expect(page.locator('.report-chips a')).toHaveCount(6)
  await expect(page.locator('.report-chips a')).toHaveText([
    'Thumbnails', 'First Looks', 'Children of 1777', 'In-Laws', 'Wives', 'Woods of Hutton'])
  await expect(page.locator('table.dl')).toHaveCount(6)
  const hrefs = await page.locator('table.dl .dl-btn').evaluateAll((els) => els.map((e) => e.getAttribute('href')))
  expect(hrefs).toEqual([
    'https://woodsurnameofessex.com/download/direct-line/',
    '#', '#', '#', '#', '#'])
  await expect(page.locator('#downloads')).toHaveCount(1)
  // family tree names — Mary Ann has no surname
  await expect(page.locator('.ft-parent .ft-name')).toHaveText(['William Wood', 'Lucy Robeson'])
  await expect(page.locator('.ft-parent .ft-detail')).toHaveText(['1777', 'Wife'])
  await expect(page.locator('.ft-kids .ft-kidname'))
    .toHaveText(['Susannah', 'Joseph', 'Mary Ann', 'Lucy', 'Frances', 'Eliza'])
  await expect(page.locator('.ft-inlaw .ft-kidname')).toHaveText('James May Gigney')
  await expect(page.locator('.ft-inlaw-label')).toHaveText('Son-in-law')
  // Greensted credit small print at the end of the page body (not the footer)
  await expect(page.locator('p.m-credit')).toHaveText(
    "Image credits: St Andrew's, Greensted, Ongar — Acabashi, CC BY-SA 4.0, via Wikimedia Commons.")
  await expect(page.locator('footer p.m-credit')).toHaveCount(0)
})

test('mysteries v43: no base64/data-URI images in page or built assets', async ({ page }) => {
  await page.goto('/mysteries/')
  const html = await page.content()
  expect(html).not.toContain('data:image/')
  const cssHrefs = await page.locator('link[rel="stylesheet"]').evaluateAll((els) => els.map((e) => (e as HTMLLinkElement).href))
  for (const href of cssHrefs) {
    const res = await page.request.get(href)
    if (res.ok()) expect(await res.text(), href).not.toContain('data:image/')
  }
  // no data-URI images anywhere; content images are real https URLs
  // (the site chrome logo /logo-wood.svg is the pre-existing local asset)
  const srcs = await page.locator('img').evaluateAll((els) => els.map((e) => (e as HTMLImageElement).src))
  for (const s of srcs) expect(s).not.toMatch(/^data:/i)
  const contentSrcs = await page.locator('.mysteries-page img')
    .evaluateAll((els) => els.map((e) => (e as HTMLImageElement).src))
  for (const s of contentSrcs) expect(s).toMatch(/^https:\/\//)
})

test('mysteries v43: no horizontal overflow at 768px and popovers fit', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 })
  await page.goto('/mysteries/')
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
  const col = page.locator('.vcol').first()
  await col.hover()
  const box = await col.locator('.vpop').boundingBox()
  expect(box!.x).toBeGreaterThanOrEqual(-1)
  expect(box!.x + box!.width).toBeLessThanOrEqual(769)
})

test('mysteries v43: no serious/critical axe violations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/mysteries/')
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
  expect(bad.map((v) => `${v.id}: ${v.help}`)).toEqual([])
})
