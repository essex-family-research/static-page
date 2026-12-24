import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// The 9 approved mockup images extracted into r2-assets/astro-public/mysteries/
// await r2-upload.yml on the merge to main, so their future R2 URLs 404 on the
// live CDN until then. Fulfil those URLs from the exact committed binaries so
// the page renders the real approved images (DOM srcs stay the R2 URLs).
// The hero (astro-public/home/) is a live CDN URL and is NOT intercepted.
const MYSTERIES_R2 = 'https://public-media.essexfr.org/media/astro-public/mysteries/'
const LOCAL_MYSTERIES_IMAGES = new Set([
  'greensted-st-andrew-church.webp',
  'thorndon-hall-ring-project.webp',
  'wm-wood-portrait.webp',
  'census-1851-heybridge.webp',
  'millar-family-group.webp',
  'mountnessing-st-giles.webp',
  'buttsbury-st-mary-church.webp',
  'wives-victorian-walking-dress.webp',
  'hutton-all-saints-church.webp',
])

test.beforeEach(async ({ page }) => {
  await page.route('**staging.essexfr.org**', (r) => r.abort())
  await page.route(`${MYSTERIES_R2}**`, async (route) => {
    const name = new URL(route.request().url()).pathname.split('/').pop() ?? ''
    const file = fileURLToPath(new URL(`../../r2-assets/astro-public/mysteries/${name}`, import.meta.url))
    if (LOCAL_MYSTERIES_IMAGES.has(name) && existsSync(file)) {
      await route.fulfill({ status: 200, contentType: 'image/webp', body: readFileSync(file) })
    } else {
      await route.fulfill({ status: 404, contentType: 'text/plain', body: 'not uploaded yet' })
    }
  })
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
  const isPhone = page.viewportSize()!.width <= 640
  for (const [sel] of SECTION_COLORS.slice(1)) {
    const pad = await page.locator(sel).evaluate((el) => {
      const cs = getComputedStyle(el)
      return [cs.paddingTop, cs.paddingBottom].join('|')
    })
    const [top, bottom] = pad.split('|')
    if (isPhone && sel === '.m-reports') {
      // mysteries-mobile-fix-2026-12-23 (bottom-spacing fix): on phones ONLY the
      // last section's bottom padding is deliberately tightened so the page ends
      // cleanly at the footer; its top padding keeps the v43 rhythm. Desktop and
      // tablet keep the symmetric >=56px rule below (minimal, justified change).
      expect(parseFloat(top), sel).toBeGreaterThanOrEqual(56)
      expect(parseFloat(bottom), sel).toBeLessThanOrEqual(20)
      continue
    }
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
  // Greensted card carries the exact approved mockup image (extracted asset)
  // with its verbatim alt/title credit; it loads (served from r2-assets here)
  const greensted = cards.nth(0).locator('img')
  await expect(greensted).toHaveAttribute(
    'src', 'https://public-media.essexfr.org/media/astro-public/mysteries/greensted-st-andrew-church.webp')
  await expect(greensted).toHaveAttribute('alt', "St Andrew's Church, Greensted, Ongar, Essex")
  await expect(greensted).toHaveAttribute(
    'title', "Photo: St Andrew's, Greensted, Ongar — Acabashi, CC BY-SA 4.0, via Wikimedia Commons")
  await expect
    .poll(() => greensted.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
    .toBe(true)
  // Ring Project card carries the exact approved mockup photograph for this
  // card — NOT the Neale engraving previously reused from Learning — and it loads
  const ring = cards.nth(1).locator('img')
  await expect(ring).toHaveAttribute(
    'src', 'https://public-media.essexfr.org/media/astro-public/mysteries/thorndon-hall-ring-project.webp')
  await expect(ring).toHaveAttribute(
    'alt', 'Thorndon Hall, the Palladian seat of Lord Petre, seen across its park in Ingrave, Essex')
  expect(await ring.getAttribute('src')).not.toContain('petre-thorndon-hall-720')
  // mockup v43 states no credit for this image — no title/credit invented
  expect(await ring.getAttribute('title')).toBeNull()
  await expect
    .poll(() => ring.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
    .toBe(true)
})

test('mysteries v43: every image renders a real bitmap (9 mockup assets + live hero)', async ({ page }) => {
  await page.goto('/mysteries/')
  // scroll the full page so lazy images load
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 700) {
      scrollTo(0, y); await new Promise((r) => setTimeout(r, 60))
    }
    scrollTo(0, 0)
  })
  const srcs = await page.locator('.mysteries-page img')
    .evaluateAll((els) => els.map((e) => (e as HTMLImageElement).src))
  expect(srcs).toEqual([
    'https://public-media.essexfr.org/media/astro-public/home/mysteries-hero.webp',
    'https://public-media.essexfr.org/media/astro-public/mysteries/greensted-st-andrew-church.webp',
    'https://public-media.essexfr.org/media/astro-public/mysteries/thorndon-hall-ring-project.webp',
    'https://public-media.essexfr.org/media/astro-public/mysteries/wm-wood-portrait.webp',
    'https://public-media.essexfr.org/media/astro-public/mysteries/census-1851-heybridge.webp',
    'https://public-media.essexfr.org/media/astro-public/mysteries/millar-family-group.webp',
    'https://public-media.essexfr.org/media/astro-public/mysteries/buttsbury-st-mary-church.webp',
    'https://public-media.essexfr.org/media/astro-public/mysteries/wives-victorian-walking-dress.webp',
    'https://public-media.essexfr.org/media/astro-public/mysteries/hutton-all-saints-church.webp',
  ])
  // the Ring Project card is its own approved asset, never the Learning engraving
  expect(srcs.join('\n')).not.toContain('petre-thorndon-hall-720')
  // every image on the page decodes (content + site chrome logo)
  const states = await page.locator('img').evaluateAll((els) =>
    els.map((e) => {
      const i = e as HTMLImageElement
      return { src: i.src, ok: i.complete && i.naturalWidth > 0 }
    }))
  for (const s of states) expect(s.ok, `${s.src} should decode`).toBe(true)
  // no flagged/empty frame remains: every figure frame holds a real <img>
  expect(await page.locator('.mysteries-page .fig-frame').count()).toBe(6)
  const emptyFrames = await page.locator('.mysteries-page .fig-frame').evaluateAll(
    (els) => els.filter((e) => e.querySelector('img') === null).length)
  expect(emptyFrames).toBe(0)
  // Wives shows the approved mockup fashion plate and decodes
  const wivesImg = page.locator('#wives .fig-frame img')
  await expect(wivesImg).toHaveCount(1)
  await expect(wivesImg).toHaveAttribute(
    'src', 'https://public-media.essexfr.org/media/astro-public/mysteries/wives-victorian-walking-dress.webp')
  await expect(wivesImg).toHaveAttribute('alt', 'Engraving of two women in Victorian walking dress')
  // mockup v43's exact crop hint is preserved verbatim
  await expect(wivesImg).toHaveAttribute('style', /object-position:\s*center 14%/)
  await expect
    .poll(() => wivesImg.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
    .toBe(true)
  // Wives keeps its exact mockup popover text — no licence invented
  await expect(page.locator('#wives .fig-details-source')).toHaveText('Source: to be verified')
  await expect(page.locator('#wives .fig-details-context'))
    .toHaveText('Period fashion plate. A verified public-domain scan will replace this at implementation.')
})

test('mysteries v43: Mountnessing place popover shows its approved thumbnail', async ({ page }) => {
  await page.goto('/mysteries/')
  const term = page.locator('.mysteries-page .term-link', { hasText: 'Mountnessing' })
  await expect(term).toHaveCount(1)
  await expect(term).toHaveAttribute('data-pop-eyebrow', 'Place')
  await expect(term).toHaveAttribute(
    'data-pop-img', 'https://public-media.essexfr.org/media/astro-public/mysteries/mountnessing-st-giles.webp')
  await term.scrollIntoViewIfNeeded()
  await term.hover()
  const pop = page.locator('#term-popover')
  await expect(pop).toBeVisible()
  await expect(pop.locator('.pop-title')).toHaveText('Mountnessing')
  await expect(pop.locator('.pop-desc'))
    .toHaveText('Parish between Ingrave and Chelmsford. Joseph Wood and Ann Nash met in service here; William’s children were born here too.')
  const thumb = pop.locator('img.pop-thumb')
  await expect(thumb).toHaveAttribute(
    'src', 'https://public-media.essexfr.org/media/astro-public/mysteries/mountnessing-st-giles.webp')
  await expect
    .poll(() => thumb.evaluate((el: HTMLImageElement) => el.naturalWidth))
    .toBeGreaterThan(0)
  // mockup v43 states no credit for this thumbnail — none invented
  await expect(pop.locator('.pop-credit')).toHaveCount(0)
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
  // CSS is inlined (build.inlineStylesheets: 'always') so Brave Shields /
  // Cloudflare Access cannot strand the page unstyled; there must be no
  // external stylesheet left, and the inline styles carry no data-URI images.
  await expect(page.locator('link[rel="stylesheet"]')).toHaveCount(0)
  const inlineCss = await page.evaluate(() =>
    [...document.querySelectorAll('style')].map((s) => s.textContent ?? '').join('\n'))
  expect(inlineCss.length).toBeGreaterThan(10_000)
  expect(inlineCss).not.toContain('data:image/')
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

/* ---- Mysteries MOBILE fixes (task mysteries-mobile-fix-2026-12-23).
   Phone assertions (<=640px) for: (1) the vertical family tree, (2) Download
   buttons visible + tappable in every report card, (3) no excess bottom white
   space — plus 1440/820 spot checks proving the v43 desktop/tablet layouts are
   unchanged. All gated on the project viewport width so every assertion is
   meaningful in the project that exercises it. */

test('mysteries mobile: family tree — vertical tree, 9 legible names, correct hierarchy', async ({ page }) => {
  test.skip(page.viewportSize()!.width > 640, 'phone-only (<=640px) fix assertions')
  await page.goto('/mysteries/')
  await page.locator('figure.ft').scrollIntoViewIfNeeded()
  const m = await page.evaluate(() => {
    const fig = document.querySelector('figure.ft')!
    const fb = fig.getBoundingClientRect()
    const box = (e: Element) => {
      const b = e.getBoundingClientRect()
      return { l: +b.left.toFixed(1), t: +b.top.toFixed(1), r: +b.right.toFixed(1), b: +b.bottom.toFixed(1) }
    }
    const names = [...document.querySelectorAll('.ft-name, .ft-kidname')].map((n) => ({
      text: n.textContent,
      fs: parseFloat(getComputedStyle(n).fontSize),
      box: box(n),
      clip: n.scrollWidth - n.clientWidth,
    }))
    const kidsEl = document.querySelector('.ft-kids')!
    const label = document.querySelector('.ft-inlaw-label')! as HTMLElement
    return {
      fig: { l: +fb.left.toFixed(1), t: +fb.top.toFixed(1), r: +fb.right.toFixed(1), b: +fb.bottom.toFixed(1) },
      names,
      kids: [...document.querySelectorAll('.ft-kids .ft-kid')].map(box),
      parents: [...document.querySelectorAll('.ft-parent')].map(box),
      parentsDir: getComputedStyle(document.querySelector('.ft-parents')!).flexDirection,
      parentsGroup: box(document.querySelector('.ft-parents')!),
      heart: box(document.querySelector('.ft-heart')!),
      inlawKid: box(document.querySelector('.ft-inlaw .ft-kid')!),
      label: { text: label.textContent, box: box(label), visibility: getComputedStyle(label).visibility },
      male: document.querySelectorAll('.ft-icon.male').length,
      female: document.querySelectorAll('.ft-icon.female').length,
      kidsDisplay: getComputedStyle(kidsEl).display,
      railH: parseFloat(getComputedStyle(kidsEl, '::before').height) || 0,
      elbowW: parseFloat(getComputedStyle(kidsEl, '::after').width) || 0,
    }
  })
  // exact names, DOM order unchanged
  expect(m.names.map((n) => n.text)).toEqual([
    'William Wood', 'Lucy Robeson', 'Susannah', 'Joseph', 'Mary Ann', 'Lucy',
    'Frances', 'Eliza', 'James May Gigney'])
  // legible: parents >=18px, child names >=16px
  for (const n of m.names.slice(0, 2)) expect(n.fs, n.text!).toBeGreaterThanOrEqual(18)
  for (const n of m.names.slice(2)) expect(n.fs, n.text!).toBeGreaterThanOrEqual(16)
  // no clipped labels, every name inside figure.ft, no overlapping name boxes
  for (const n of m.names) {
    expect(n.clip, `clip ${n.text}`).toBeLessThanOrEqual(1)
    expect(n.box.l, `left ${n.text}`).toBeGreaterThanOrEqual(m.fig.l - 0.5)
    expect(n.box.r, `right ${n.text}`).toBeLessThanOrEqual(m.fig.r + 0.5)
    expect(n.box.t, `top ${n.text}`).toBeGreaterThanOrEqual(m.fig.t - 0.5)
    expect(n.box.b, `bottom ${n.text}`).toBeLessThanOrEqual(m.fig.b + 0.5)
  }
  for (let i = 0; i < m.names.length; i++) {
    for (let j = i + 1; j < m.names.length; j++) {
      const a = m.names[i].box, c = m.names[j].box
      const overlap = !(a.b <= c.t + 0.5 || c.b <= a.t + 0.5 || a.r <= c.l + 0.5 || c.r <= a.l + 0.5)
      expect(overlap, `${m.names[i].text} overlaps ${m.names[j].text}`).toBe(false)
    }
  }
  // couple: stacked parent cards joined by the heart BETWEEN them
  expect(m.parentsDir).toBe('column')
  expect(m.heart.t).toBeGreaterThanOrEqual(m.parents[0].b - 0.5)
  expect(m.heart.b).toBeLessThanOrEqual(m.parents[1].t + 0.5)
  // hierarchy: parents above children; six children in ONE column (same x, y
  // ascending), fed by the parents' stem through a continuous rail + elbow
  expect(m.parentsGroup.b).toBeLessThan(m.kids[0].t)
  expect(m.kidsDisplay).toBe('flex')
  expect(m.railH).toBeGreaterThanOrEqual(300)
  expect(m.elbowW).toBeGreaterThanOrEqual(50)
  for (const k of m.kids) expect(k.l).toBeCloseTo(m.kids[0].l, 0)
  for (let i = 1; i < m.kids.length; i++) expect(m.kids[i].t).toBeGreaterThan(m.kids[i - 1].t)
  for (const g of [m.parentsGroup, { l: m.kids[0].l, t: m.kids[0].t, r: m.kids[5].r, b: m.kids[5].b }, m.inlawKid]) {
    expect(g.l).toBeGreaterThanOrEqual(m.fig.l - 0.5)
    expect(g.r).toBeLessThanOrEqual(m.fig.r + 0.5)
  }
  // son-in-law: separate captioned group BELOW all six children (never a 7th
  // child, joined to no daughter)
  expect(m.inlawKid.t).toBeGreaterThan(m.kids[5].b)
  expect(m.label.text).toBe('Son-in-law')
  expect(m.label.visibility).not.toBe('hidden')
  expect(m.label.box.t).toBeLessThan(m.inlawKid.t) // caption above his card
  expect(m.label.box.l).toBeGreaterThanOrEqual(m.fig.l - 0.5)
  expect(m.label.box.r).toBeLessThanOrEqual(m.fig.r + 0.5)
  // icons unchanged (as currently): 3 male + 6 female
  expect(m.male).toBe(3)
  expect(m.female).toBe(6)
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
})

test('mysteries mobile: Download button visible, in-card and >=44px in all 6 report cards', async ({ page }) => {
  test.skip(page.viewportSize()!.width > 640, 'phone-only (<=640px) fix assertions')
  await page.goto('/mysteries/')
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
  const btns = page.locator('table.dl .dl-btn')
  await expect(btns).toHaveCount(6)
  await expect(btns).toHaveText(Array(6).fill('Download'))
  for (let i = 0; i < 6; i++) {
    const btn = btns.nth(i)
    await btn.scrollIntoViewIfNeeded()
    await expect(btn, `btn ${i}`).toBeVisible()
    await expect(btn, `btn ${i}`).toBeInViewport()
    const bb = await btn.boundingBox()
    expect(bb!.height, `btn ${i} height`).toBeGreaterThanOrEqual(44)
    expect(bb!.width, `btn ${i} width`).toBeGreaterThanOrEqual(44)
    // fully inside its report-block — no clipping, no horizontal scroll needed
    const cb = await page.locator('.report-block').nth(i).boundingBox()
    expect(bb!.x, `btn ${i} left in card`).toBeGreaterThanOrEqual(cb!.x - 0.5)
    expect(bb!.x + bb!.width, `btn ${i} right in card`).toBeLessThanOrEqual(cb!.x + cb!.width + 0.5)
    expect(bb!.y, `btn ${i} top in card`).toBeGreaterThanOrEqual(cb!.y - 0.5)
    expect(bb!.y + bb!.height, `btn ${i} bottom in card`).toBeLessThanOrEqual(cb!.y + cb!.height + 0.5)
  }
  // the stacked row keeps the record's own text and labels its date with the
  // thead's "Update Date" wording (thead itself is redundant on phones)
  await expect(page.locator('#thumbnails table.dl tbody td:first-child')).toHaveText('Direct Line')
  const dateCell = page.locator('#thumbnails table.dl tbody td:nth-child(3)')
  await expect(dateCell).toHaveText('2023-06-06')
  const dateLabel = await dateCell.evaluate((el) => getComputedStyle(el, '::before').content)
  expect(dateLabel).toContain('Update Date')
})

test('mysteries mobile: page ends cleanly at the footer (no excess bottom white space)', async ({ page }) => {
  test.skip(page.viewportSize()!.width > 640, 'phone-only (<=640px) fix assertions')
  await page.goto('/mysteries/')
  const m = await page.evaluate(() => {
    const doc = document.documentElement
    const f = document.querySelector('footer')!
    const credit = document.querySelector('p.m-credit')!
    const last = [...document.querySelectorAll('.report-block')].pop()!
    const fb = f.getBoundingClientRect()
    return {
      belowFooter: doc.scrollHeight - (fb.bottom + scrollY),
      gapCreditToFooter: fb.top - credit.getBoundingClientRect().bottom,
      gapLastCardToFooter: fb.top - last.getBoundingClientRect().bottom,
      footerPadTop: parseFloat(getComputedStyle(f).paddingTop),
      footerPadBottom: parseFloat(getComputedStyle(f).paddingBottom),
    }
  })
  // the document must end exactly at the footer's bottom edge
  expect(Math.abs(m.belowFooter)).toBeLessThanOrEqual(1)
  expect(m.gapCreditToFooter).toBeLessThanOrEqual(20)
  expect(m.gapLastCardToFooter).toBeLessThanOrEqual(90)
  expect(m.footerPadBottom).toBeLessThanOrEqual(20)
  expect(m.footerPadTop).toBeLessThanOrEqual(32)
})

test('mysteries desktop 1440: v43 layout unchanged (tree row + bus, 4-col table, footer padding)', async ({ page }) => {
  test.skip(page.viewportSize()!.width < 1440, 'desktop-only unchanged check (base 1b61007 values)')
  await page.goto('/mysteries/')
  const m = await page.evaluate(() => {
    const cs = (el: Element) => getComputedStyle(el)
    const btn = document.querySelector('#thumbnails .dl-btn')!
    const tr = btn.closest('tr')!
    const bb = btn.getBoundingClientRect()
    const tb = tr.getBoundingClientRect()
    return {
      parentsDir: cs(document.querySelector('.ft-parents')!).flexDirection,
      kidsTracks: cs(document.querySelector('.ft-kids')!).gridTemplateColumns.split(' ').length,
      kidsDisplay: cs(document.querySelector('.ft-kids')!).display,
      busDisplay: cs(document.querySelector('.ft-bus')!).display,
      kidNameFS: cs(document.querySelector('.ft-kidname')!).fontSize,
      parentNameFS: cs(document.querySelector('.ft-parent .ft-name')!).fontSize,
      thDisplay: [...document.querySelectorAll('#downloads th')].map((th) => cs(th).display),
      tableW: document.querySelector('#downloads')!.getBoundingClientRect().width,
      btnInRow: bb.top >= tb.top - 0.5 && bb.bottom <= tb.bottom + 0.5 && bb.left >= tb.left - 0.5 && bb.right <= tb.right + 0.5,
      btnH: cs(btn).height,
      btnPad: cs(btn).padding,
      btnFS: cs(btn).fontSize,
      footerTop: cs(document.querySelector('footer')!).paddingTop,
      footerBottom: cs(document.querySelector('footer')!).paddingBottom,
      reportsPadBottom: cs(document.querySelector('.m-reports')!).paddingBottom,
      creditMargin: cs(document.querySelector('p.m-credit')!).margin,
    }
  })
  expect(m.parentsDir).toBe('row')
  expect(m.kidsDisplay).toBe('grid')
  expect(m.kidsTracks).toBe(6)
  expect(m.busDisplay).not.toBe('none')
  expect(m.kidNameFS).toBe('15px')
  expect(m.parentNameFS).toBe('19px')
  expect(m.thDisplay).toEqual(['table-cell', 'table-cell', 'table-cell', 'table-cell'])
  expect(m.tableW).toBeGreaterThanOrEqual(520)
  expect(m.btnInRow).toBe(true)
  expect(m.btnH).toBe('35px')
  expect(m.btnPad).toBe('9px 22px')
  expect(m.btnFS).toBe('14.5px')
  expect(m.footerTop).toBe('56px')
  expect(m.footerBottom).toBe('36px')
  expect(m.reportsPadBottom).toBe('120px')
  expect(m.creditMargin).toBe('14px 24px 0px')
})

test('mysteries tablet 820: no regression — parents row, 3-col kids, Download in bounds', async ({ page }) => {
  test.skip(page.viewportSize()!.width !== 820, 'tablet-only (820px) unchanged check')
  await page.goto('/mysteries/')
  const m = await page.evaluate(() => {
    const cs = (el: Element) => getComputedStyle(el)
    const btn = document.querySelector('#thumbnails .dl-btn')!
    const card = btn.closest('article')!
    const bb = btn.getBoundingClientRect()
    const cb = card.getBoundingClientRect()
    return {
      parentsDir: cs(document.querySelector('.ft-parents')!).flexDirection,
      kidsTracks: cs(document.querySelector('.ft-kids')!).gridTemplateColumns.split(' ').length,
      btnVisibleInCard:
        bb.width > 0 && bb.height > 0 &&
        bb.left >= cb.left - 0.5 && bb.right <= cb.right + 0.5,
      footerTop: cs(document.querySelector('footer')!).paddingTop,
      footerBottom: cs(document.querySelector('footer')!).paddingBottom,
    }
  })
  expect(m.parentsDir).toBe('row')
  expect(m.kidsTracks).toBe(3)
  expect(m.btnVisibleInCard).toBe(true)
  expect(m.footerTop).toBe('56px')
  expect(m.footerBottom).toBe('36px')
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
})
