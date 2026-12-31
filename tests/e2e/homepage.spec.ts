import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

// Approved homepage mockup (mockup-approved.html, 2026-12-22): hero video,
// Weight Wave H1, glass search + typewriter placeholder, Family to Family,
// bento pillars, How it works, Featured this week, Join, silver footer.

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

test('renders all sections, headings and anchors', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Find your ancestors behind the records.' })).toBeAttached()
  for (const t of [
    'Thank you for visiting our site',
    'Where would you like to begin?',
    'How it works',
    'Featured this week',
    'Researching a Wood family in Essex?',
  ]) await expect(page.getByRole('heading', { name: t })).toBeAttached()
  // v11 menubar (single shared component): nav = Home · Collections(btn) ·
  // Learning · Mysteries(btn) · Community; account = Sign in + Create account.
  // At <=760px the nav row is replaced by the burger (asserted in the drawer
  // test), so its visibility is desktop/tablet-only here.
  const nav = page.locator('header.site-header nav[aria-label="Main"]')
  if ((page.viewportSize()?.width ?? 1440) > 760) await expect(nav).toBeVisible()
  await expect(page.locator('footer')).toBeVisible()
  await expect(nav.locator('a')).toHaveCount(3)
  await expect(nav.locator('button[data-menu]')).toHaveCount(2)
  await expect(page.locator('header.site-header .account a')).toHaveCount(2)
  await expect(page.locator('header.site-header .brand')).toHaveAttribute('href', '/')
  for (const href of ['/', '/learning/', 'https://essexfr-platform-preview.wudessex.workers.dev/community'])
    await expect(nav.locator(`a[href="${href}"]`)).toBeAttached()
  // Maps/Wills live in the Collections dropdown (still in the DOM) as
  // same-domain relative links with a canonical trailing slash (the collections
  // repo serves /maps/ and /wills/ same-domain). Blog is not part of the
  // approved v11 menubar (mockup has no Blog entry) — it stays reachable from
  // the footer nav. .first(): "Parishes" intentionally reuses the Maps target
  // as the closest real parish-browsing route.
  for (const href of ['/maps/', '/wills/'])
    await expect(page.locator(`header.site-header #mega-collections a[href="${href}"]`).first()).toBeAttached()
  await expect(page.locator('footer a[href="https://essexfr.org/blog"]').first()).toBeAttached()
})

test('noindex meta and canonical', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://essexfr.org/')
})

test('Maps/Wills links are same-domain /maps/ and /wills/ (nav, chips, CTA)', async ({ page }) => {
  await page.goto('/')
  // hero chips
  await expect(page.locator('.chips .chip[href="/maps/"]')).toBeAttached()
  await expect(page.locator('.chips .chip[href="/wills/"]')).toBeAttached()
  // bento pillar CTAs (href on the whole card)
  await expect(page.locator('a.pillar[href="/maps/"]')).toBeAttached()
  await expect(page.locator('a.pillar[href="/wills/"]')).toBeAttached()
  // menubar Collections dropdown (Maps, Parishes → /maps/; Wills,
  // How to read a will → /wills/)
  const mega = page.locator('header.site-header #mega-collections')
  await expect(mega.locator('a[href="/maps/"]')).toHaveCount(2)
  await expect(mega.locator('a[href="/wills/"]')).toHaveCount(2)
  // no absolute essexfr.org Maps/Wills link survives anywhere on the page
  const absBad = await page.locator('a[href*="essexfr.org/maps"], a[href*="essexfr.org/wills"]').count()
  expect(absBad).toBe(0)
  // canonical stays the production absolute URL
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://essexfr.org/')
})

test('breadcrumb "Home" is left-aligned inside the hero, modest gap to the title', async ({ page }) => {
  await page.goto('/')
  const nav = page.locator('nav[aria-label="Breadcrumb"]')
  await expect(nav).toHaveCount(1)
  await expect(nav.locator('[aria-current="page"]')).toHaveText('Home')
  const hero = await page.locator('.hero').boundingBox()
  const box = await nav.boundingBox()
  expect(box!.x).toBeGreaterThanOrEqual(hero!.x)
  expect(box!.x).toBeLessThan(page.viewportSize()!.width / 2)
  // no white strip: breadcrumb sits on the dark hero
  const bg = await nav.evaluate((el) => getComputedStyle(el).backgroundColor)
  expect(bg).toMatch(/rgba\(0, 0, 0, 0\)|transparent/)
})

test('hero video: full-bleed autoplay loop with scrim, pause/play toggle', async ({ page }) => {
  await page.goto('/')
  const v = page.locator('.hero-bg-video')
  await expect(v).toHaveCount(1)
  for (const attr of ['autoplay', 'muted', 'loop', 'playsinline']) await expect(v).toHaveAttribute(attr, /.*/)
  await expect(v).toHaveAttribute('poster', /hero-map\.webp$/)
  await expect(v.locator('source')).toHaveAttribute('src', /hero-video-slow\.mp4$/)
  await expect(page.locator('.hero-scrim')).toHaveCount(1)
  // hero copy sits over the video (z-index above it)
  const zs = await page.evaluate(() => {
    const g = (s: string) => getComputedStyle(document.querySelector(s)!).zIndex
    return { grid: g('.hero-grid'), video: g('.hero-bg-video') }
  })
  expect(Number(zs.grid)).toBeGreaterThan(Number(zs.video === 'auto' ? -1 : zs.video))
  // toggle flips label + playback state
  const btn = page.locator('.hero-video-toggle')
  await expect(btn).toHaveAttribute('aria-label', /Pause hero video/)
  const before = await v.evaluate((el: HTMLVideoElement) => el.paused)
  await btn.click()
  await expect(btn).toHaveAttribute('aria-label', before ? /Pause hero video/ : /Play hero video/)
  // playback flips only where the codec is available (headless chromium may
  // lack h264; production browsers play the mp4)
  const canPlay = await v.evaluate((el: HTMLVideoElement) => el.canPlayType('video/mp4') !== '')
  if (canPlay) {
    const after = await v.evaluate((el: HTMLVideoElement) => el.paused)
    expect(after).toBe(!before)
  }
  await btn.click()
  await expect(btn).toHaveAttribute('aria-label', /Pause hero video/)
})

test('H1 Weight Wave: per-letter spans, 55ms stagger, 6s loop, words wrap intact', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('h1.hero-title')).toHaveAttribute('aria-label', 'Find your ancestors behind the records.')
  await expect(page.locator('h1 .type-ghost')).toHaveText('Find your ancestors behind the records.')
  await expect.poll(() => page.locator('h1 .blur-letter').count()).toBeGreaterThan(30)
  await expect(page.locator('h1 .blur-word').first()).toHaveCount(1)
  const a0 = await page.locator('h1 .blur-letter').nth(0).evaluate((el) => {
    const cs = getComputedStyle(el)
    return { name: cs.animationName, duration: cs.animationDuration, delay: cs.animationDelay, iter: cs.animationIterationCount }
  })
  const a1 = await page.locator('h1 .blur-letter').nth(1).evaluate((el) => getComputedStyle(el).animationDelay)
  expect(a0.name).toBe('hero-weight-wave')
  expect(a0.duration).toBe('6s')
  expect(a0.iter).toBe('infinite')
  expect(a0.delay).toBe('0s')
  expect(a1).toBe('0.055s')
  // word wrappers keep wrapping intact
  const wraps = await page.locator('h1 .blur-word').evaluateAll((els) => els.map((e) => getComputedStyle(e).whiteSpace))
  expect(new Set(wraps)).toEqual(new Set(['nowrap']))
})

test('search form targets production search', async ({ page }) => {
  await page.goto('/')
  const form = page.locator('form[role="search"]')
  await expect(form).toHaveAttribute('action', 'https://essexfr.org/search')
  await expect(form).toHaveAttribute('method', /get/i)
  await expect(form.locator('input[name="q"]')).toHaveAttribute('minlength', '2')
  await expect(form.locator('input[name="q"]')).toHaveAttribute('placeholder', /Surname, parish or place/)
  // magnifier icon inside the glass pill
  await expect(form.locator('.search-icon svg')).toHaveCount(1)
})

test('typewriter placeholder cycles phrases, pauses while typing', async ({ page }) => {
  await page.goto('/')
  const input = page.locator('#q')
  await expect.poll(() => input.getAttribute('placeholder')).not.toBe('Surname, parish or place…')
  await expect(input).toHaveAttribute('placeholder', /▌/)
  // focus stops the typewriter at the static phrase
  await input.focus()
  await expect(input).toHaveAttribute('placeholder', 'Surname, parish or place…')
  await page.waitForTimeout(300)
  await expect(input).toHaveAttribute('placeholder', 'Surname, parish or place…')
})

test('Family to Family: exact copy, stats, hover-only caption popover', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Family to Family', { exact: true })).toBeAttached()
  await expect(page.getByText('Wood Surname of Essex seeks out every Wood family residing in Essex before 1852', { exact: false })).toBeAttached()
  for (const t of ['53,347', '85%', '1,502', '<300']) await expect(page.locator('.about-stat b', { hasText: t })).toHaveCount(1)
  await expect(page.getByText('people named Wood on the 1841 Census')).toBeAttached()
  const photo = page.locator('.about-photo img')
  await expect(photo).toHaveAttribute('src', /three%20gen%20of%20our%20family\.webp$/)
  await expect.poll(() => photo.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true)
  // caption is a popover: hidden until hover/focus (image component rule)
  const cap = page.locator('.about-caption')
  await expect(cap).toHaveCSS('opacity', '0')
  await page.locator('.about-photo').hover()
  await expect(cap).toHaveCSS('opacity', '1')
  await expect(cap).toContainText('Three Generations of Our Family')
  await page.mouse.move(0, 0)
  await expect(cap).toHaveCSS('opacity', '0')
  await page.locator('.about-photo').focus()
  await expect(cap).toHaveCSS('opacity', '1')
  await expect(page.locator('.about-cta')).toHaveAttribute('href', 'https://essexfr.org/blog')
})

test('bento pillars: Maps full-width, pairs below, slideshows + dash indicators', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Where would you like to begin?' })).toBeAttached()
  await expect(page.getByText('Five ways into the archive. Pick the one that matches what you are looking for.')).toBeAttached()
  const cards = page.locator('.pillar')
  await expect(cards).toHaveCount(5)
  const titles = await cards.locator('h3').allTextContents()
  expect(titles).toEqual(['Maps', 'Wills', 'Learning', 'Mysteries', 'Blog'])
  // copy / eyebrows / CTAs / links exactly as the mockup
  const spec: [string, string, string, string][] = [
    ['Maps', 'Parish boundaries', 'Explore maps', '/maps/'],
    ['Wills', 'Probate', 'Read the wills', '/wills/'],
    ['Learning', 'Start here', 'Start learning', '/learning/'],
    ['Mysteries', 'Open cases', 'Open a case', '/mysteries/'],
    ['Blog', 'From the journal', 'Read the blog', 'https://essexfr.org/blog'],
  ]
  for (const [title, tag, cta, href] of spec) {
    const card = cards.filter({ has: page.getByRole('heading', { name: title, exact: true }) })
    await expect(card.locator('.pillar-tag')).toHaveText(tag)
    await expect(card.locator('.cta')).toHaveText(cta)
    await expect(card).toHaveAttribute('href', href)
  }
  // full-bleed slideshow images + dashes (2/2/2/3/2), first slide active
  const counts = [2, 2, 2, 3, 2]
  for (let i = 0; i < 5; i++) {
    await expect(cards.nth(i).locator('.pillar-media img')).toHaveCount(counts[i])
    await expect(cards.nth(i).locator('.pillar-dashes i')).toHaveCount(counts[i])
    await expect(cards.nth(i).locator('.pillar-media img.active')).toHaveCount(1)
    await expect(cards.nth(i).locator('.pillar-dashes i.active')).toHaveCount(1)
    await expect(cards.nth(i).locator('.pillar-media img').first()).toHaveAttribute('src', /\/media\/astro-public\/home\//)
  }
  // Maps card spans the full grid; the others pair up below (single column on mobile)
  const grid = await page.locator('.pillar-grid').boundingBox()
  const first = await cards.nth(0).boundingBox()
  const second = await cards.nth(1).boundingBox()
  expect(first!.width).toBeGreaterThan(grid!.width * 0.9)
  const vw = page.viewportSize()!.width
  if (vw > 760) expect(second!.width).toBeLessThan(grid!.width * 0.6)
  else expect(second!.width).toBeGreaterThan(grid!.width * 0.9)
  // heights ~360 (wide) / ~350 (pairs) desktop
  expect(first!.height).toBeGreaterThanOrEqual(vw <= 760 ? 315 : 340)
})

test('pillar slideshows crossfade on a timer (Ken Burns active slide)', async ({ page }) => {
  await page.goto('/')
  const first = page.locator('.pillar').first()
  await expect(first.locator('.pillar-media img').first()).toHaveClass(/active/)
  await expect(first.locator('.pillar-media img').nth(1)).not.toHaveClass(/active/)
  await page.waitForTimeout(6200)
  await expect(first.locator('.pillar-media img').nth(1)).toHaveClass(/active/)
  await expect(first.locator('.pillar-dashes i').nth(1)).toHaveClass(/active/)
})

test('How it works: exact 3-step Wood journey', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'How it works' })).toBeAttached()
  await expect(page.getByText('The same path we use to sort fewer than 300 Essex Wood households into families.')).toBeAttached()
  for (const t of ['Place them on the map', 'Prove it in the wills', 'Eliminate, then share'])
    await expect(page.getByRole('heading', { name: t })).toBeAttached()
  await expect(page.getByText('Start with a parish on Maps. Boundaries, neighbouring villages and the church they actually attended', { exact: false })).toBeAttached()
  await expect(page.locator('.step')).toHaveCount(3)
})

test('Featured this week: dark band, 3 crossfading sets, dots navigate', async ({ page }) => {
  await page.goto('/')
  const band = page.locator('.featured')
  await expect(page.getByRole('heading', { name: 'Featured this week' })).toBeAttached()
  await expect(page.getByText('A parish, a voice and a story — chosen from the archive and refreshed each week.')).toBeAttached()
  const bg = await band.evaluate((el) => getComputedStyle(el).backgroundImage)
  expect(bg).toContain('linear-gradient')
  const vp = page.locator('.feature-viewport')
  await expect(vp.locator('.feature-slide')).toHaveCount(3)
  await expect(vp.locator('.feature-slide.is-active .feature')).toHaveCount(3)
  // real Learning article titles (no placeholder text, no invented counts)
  await expect(vp.getByRole('heading', { name: 'Dissenting Voices' })).toBeAttached()
  await expect(vp.getByRole('heading', { name: 'Explore Nonconformity in Essex' })).toBeAttached()
  await expect(vp.getByRole('heading', { name: 'The Phillimore Atlas and the Borders of Essex' })).toBeAttached()
  await expect(page.getByText('Placeholder', { exact: false })).toHaveCount(0)
  // real routes for the Learning guides
  await expect(vp.locator('a[href="/learning/catholic-history/"]')).toBeAttached()
  await expect(vp.locator('a[href="/learning/land-records/"]')).toBeAttached()
  // crossfade by opacity only (750ms), fixed frame (grid stack)
  const t = await vp.locator('.feature-slide').first().evaluate((el) => getComputedStyle(el).transition)
  expect(t).toContain('0.75s')
  // dots navigate manually and mark aria-current
  const dots = page.locator('.feature-dot')
  await expect(dots).toHaveCount(3)
  await dots.nth(1).click()
  await expect(vp).toHaveAttribute('data-index', '1')
  await expect(vp.locator('.feature-slide').nth(1)).toHaveClass(/is-active/)
  await expect(dots.nth(1)).toHaveAttribute('aria-current', 'true')
  await expect(dots.nth(0)).not.toHaveAttribute('aria-current', 'true')
})

test('Featured sets auto-rotate on the 5s cycle', async ({ page }) => {
  await page.goto('/')
  const vp = page.locator('.feature-viewport')
  await expect(vp).toHaveAttribute('data-index', '0')
  await expect(vp).toHaveAttribute('data-index', '1', { timeout: 8000 })
})

test('featured cards link to real Learning articles; the whole card is clickable', async ({ page, request }) => {
  // pin the carousel before anything else: the product honours
  // prefers-reduced-motion (no auto-rotate at all — see the rotation script in
  // index.astro), so the set under test cannot change mid-test however slow the
  // checks below run. Focus inside the viewport (focusin handler in index.astro)
  // is kept as a second lock and as the start point for the Tab check below.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const active = page.locator('.feature-slide.is-active')
  const firstCta = active.locator('a.cta').first()
  await firstCta.focus()
  const hero = {
    href: (await firstCta.getAttribute('href'))!,
    title: (await active.locator('.feature h3').first().textContent())!.trim(),
  }
  // the click below must prove navigation to this exact set-1 card
  expect(hero).toEqual({ href: '/learning/dissenting-voices/', title: 'Dissenting Voices' })

  // all 9 cards (3 sets × 3) link to their Learning article
  const expected: Record<string, string> = {
    'Dissenting Voices': '/learning/dissenting-voices/',
    'Church Attendance and Its Social Network': '/learning/church-attendance-and-its-social-network/',
    'Protestant Parishes of Essex': '/learning/protestant-parishes/',
    'Explore Nonconformity in Essex': '/learning/explore-nonconformity-in-essex/',
    'Catholic History in Essex': '/learning/catholic-history/',
    'Petre Family': '/learning/petre-family/',
    'The Phillimore Atlas and the Borders of Essex': '/learning/phillimore-atlas-and-the-borders-of-essex/',
    'Land Records': '/learning/land-records/',
    'Why Public Houses Matter to Family Historians': '/learning/why-public-houses-matter-to-family-historians/',
  }
  const cards = page.locator('.feature')
  await expect(cards).toHaveCount(9)
  const hrefs: string[] = []
  for (let i = 0; i < 9; i++) {
    const card = cards.nth(i)
    const title = (await card.locator('h3').textContent())!.trim()
    const href = await card.locator('a.cta').getAttribute('href')
    expect(href).toBe(expected[title])
    expect(/^\/learning\/[a-z0-9-]+\/$/.test(href!)).toBe(true)
    hrefs.push(href!)
  }
  expect(new Set(hrefs).size).toBe(9)

  // every slug exists in the Learning catalog…
  const catalog: { slug: string }[] = JSON.parse(
    readFileSync(new URL('../../src/data/learning/articles.json', import.meta.url), 'utf8'),
  )
  const slugs = new Set(catalog.map((a) => a.slug))
  for (const href of hrefs) expect(slugs.has(href.slice('/learning/'.length, -1))).toBe(true)
  // …and every article route serves 200
  for (const href of hrefs) expect((await request.get(href)).status()).toBe(200)

  // whole card is the link (stretched-link): every region of a card
  // hit-tests to its CTA anchor
  const heroCard = active.locator('.feature').first()
  await heroCard.scrollIntoViewIfNeeded()
  const covered = await heroCard.evaluate((el) => {
    const r = el.getBoundingClientRect()
    const anchor = el.querySelector('a.cta')
    return [[0.5, 0.12], [0.5, 0.4], [0.25, 0.65], [0.75, 0.88]].map(([x, y]) => {
      const hit = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y)
      return hit != null && hit.closest('a.cta') === anchor
    })
  })
  expect(covered).toEqual([true, true, true, true])

  // keyboard focus stays visible on the stretched link (Tab → next card's CTA)
  await page.keyboard.press('Tab')
  const focusState = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement
    return {
      isCardCta: el.classList.contains('cta') && el.closest('.feature') != null,
      focusVisible: el.matches(':focus-visible'),
      outline: getComputedStyle(el).outlineStyle,
    }
  })
  expect(focusState).toEqual({ isCardCta: true, focusVisible: true, outline: 'solid' })

  // a real click on the card body (its figure) follows the link to the article.
  // The Tab above scrolls the single-column mobile stack, so the figure's box
  // can sit above the viewport top when measured (boundingBox is viewport-
  // relative, and mouse/touch clicks do NOT auto-scroll): re-scroll the figure
  // into view first and require the click point on-screen so the click cannot
  // silently hit nothing. The carousel must still be pinned on the set captured
  // above (active-slide locators re-resolve on every action).
  const errs = (page as any).__errors as string[]
  const homepageErrors = errs.length
  await expect(page.locator('.feature-viewport')).toHaveAttribute('data-index', '0')
  const fig = heroCard.locator('figure')
  await fig.evaluate((el) => el.scrollIntoView({ block: 'center', inline: 'center' }))
  const figBox = await fig.boundingBox()
  const size = page.viewportSize()!
  const pt = { x: figBox!.x + figBox!.width / 2, y: figBox!.y + figBox!.height / 2 }
  expect(pt.x).toBeGreaterThanOrEqual(0)
  expect(pt.x).toBeLessThanOrEqual(size.width)
  expect(pt.y).toBeGreaterThan(0)
  expect(pt.y).toBeLessThan(size.height)
  // the exact click point hit-tests to the card's stretched CTA link
  const onCardLink = await page.evaluate(({ x, y }) => {
    const hit = document.elementFromPoint(x, y)
    return hit != null && hit.closest('a.cta') != null
  }, pt)
  expect(onCardLink).toBe(true)
  // real input: a touch tap on the touch projects, a mouse click elsewhere
  if (test.info().project.use.hasTouch) await page.touchscreen.tap(pt.x, pt.y)
  else await page.mouse.click(pt.x, pt.y)
  await expect(page).toHaveURL(hero.href)
  await expect(page.locator('h1')).toContainText(hero.title)
  // destination-page console noise is out of scope for this homepage test
  errs.length = homepageErrors
})

test('Join the research: white editorial, burgundy pill + burgundy-bordered contact', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Join the research')).toBeAttached()
  await expect(page.getByRole('heading', { name: 'Researching a Wood family in Essex?' })).toBeAttached()
  const join = page.locator('.section.join')
  await expect(join).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  const primary = page.locator('.join-band .btn-primary')
  await expect(primary).toHaveText('Create free account')
  await expect(primary).toHaveAttribute('href', 'https://essexfr.org/account')
  await expect(primary).toHaveCSS('background-color', 'rgb(139, 7, 28)')
  const secondary = page.locator('.join-band .btn-secondary')
  await expect(secondary).toHaveText('Contact us')
  await expect(secondary).toHaveAttribute('href', 'https://essexfr.org/contact')
  const border = await secondary.evaluate((el) => {
    const cs = getComputedStyle(el)
    return { w: cs.borderTopWidth, style: cs.borderTopStyle, c: cs.borderTopColor }
  })
  // mockup sets border:1.5px solid #8b071c (Chrome snaps computed width to px)
  expect(['1px', '1.5px']).toContain(border.w)
  expect(border.style).toBe('solid')
  expect(border.c).toBe('rgb(139, 7, 28)')
})

test('footer: silver band, single nav system, Explore/About/Sources, copyright line', async ({ page }) => {
  await page.goto('/')
  const foot = page.locator('footer')
  const bg = await foot.evaluate((el) => getComputedStyle(el).backgroundImage)
  expect(bg).toContain('linear-gradient')
  // single nav system — the duplicated link row is not displayed
  await expect(foot.locator('.foot-links')).toHaveCSS('display', 'none')
  for (const h of ['Explore', 'About', 'Sources']) await expect(foot.getByRole('heading', { name: h })).toBeAttached()
  await expect(foot.locator('.foot-cols')).toHaveCount(1)
  await expect(foot.locator('.foot-note')).toHaveText(
    '© Essex Family Research · Wood Surname of Essex. Parish maps, wills and stories from centuries of Essex life.')
  await expect(foot.locator('.foot-cols a[href="/learning/"]')).toBeAttached()
  await expect(foot.locator('.foot-cols a[href="/mysteries/"]')).toBeAttached()
  // Maps/Wills in the footer Explore column are same-domain relative links
  await expect(foot.locator('.foot-cols a[href="/maps/"]')).toHaveText('Parish maps')
  await expect(foot.locator('.foot-cols a[href="/wills/"]')).toHaveText('Historic wills')
  // no workers.dev link anywhere on the page serves Maps/Wills (Community/auth
  // links stay on workers.dev; they are not Maps/Wills)
  const workersLinks = await page.locator('a[href*="workers.dev"]').evaluateAll(
    (els) => els.map((e) => ({ href: e.getAttribute('href')!, text: (e.textContent || '').trim() })),
  )
  for (const l of workersLinks) {
    expect(/\/(maps|wills)\/?$/.test(l.href)).toBe(false)
    expect(/maps|wills/i.test(l.text)).toBe(false)
  }
})

test('R2 images load (family photo, pillar slideshows, featured sets)', async ({ page }) => {
  await page.goto('/')
  const imgs = page.locator('.pillar-media img, .feature-slide img, .about-photo img')
  const n = await imgs.count()
  expect(n).toBe(21) // 11 pillar + 9 featured (3 sets × 3) + 1 family photo
  for (let i = 0; i < n; i++) {
    const src = await imgs.nth(i).getAttribute('src')
    expect(src).toContain('/media/astro-public/')
  }
  await expect.poll(() =>
    imgs.first().evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true)
})

test('mobile drawer: burger opens 7-item menu, closes via button/Escape/link', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'drawer is mobile-only (<=760px)')
  await page.goto('/')
  // keep the test on the homepage: block external requests (R2 not needed here)
  await page.route((url) => url.hostname !== '127.0.0.1', (r) => r.abort())
  const btn = page.locator('.site-header .burger')
  const panel = page.locator('#mega-mobile')
  await expect(btn).toBeVisible()
  await btn.click()
  await expect(btn).toHaveAttribute('aria-expanded', 'true')
  await expect(panel).toHaveClass(/open/)
  // Home, Collections (Maps/Wills), Learning, Mysteries (3 sublinks),
  // Community, Sign in, Create account
  await expect(panel.locator('a')).toHaveCount(10)
  for (const href of ['/', '/maps/', '/wills/', '/learning/', '/mysteries/#core-parishes', '/mysteries/#ring-project', '/mysteries/', 'https://essexfr-platform-preview.wudessex.workers.dev/community', 'https://essexfr-platform-preview.wudessex.workers.dev/wall/login', 'https://essexfr-platform-preview.wudessex.workers.dev/wall/signup'])
    await expect(panel.locator(`a[href="${href}"]`)).toBeAttached()
  // Escape closes and returns focus to the toggle
  await page.keyboard.press('Escape')
  await expect(panel).not.toHaveClass(/open/)
  await expect(btn).toBeFocused()
  // link click closes too (click without following the href so the test can
  // observe the drawer state; the panel handler runs either way)
  await btn.click()
  await expect(panel).toHaveClass(/open/)
  await page.evaluate(() => {
    const a = document.querySelector('#mega-mobile a[href="/learning/"]') as HTMLElement
    a.addEventListener('click', (e) => e.preventDefault())
    a.click()
  })
  await expect(panel).not.toHaveClass(/open/)
  // desktop nav row is replaced by the burger at this width
  await expect(page.locator('.site-header nav[aria-label="Main"]')).toBeHidden()
})

test('desktop: no burger, centred nav, Sign in + Create account actions', async ({ page }, testInfo) => {
  // UPDATED for menubar v11: the old search icon / "Account" pill are not part
  // of the approved v11 mockup; guest account actions are Sign in + the
  // burgundy Create account pill, and the nav is a flex row (not the old
  // .nav-links grid). Layout order brand < nav < account is unchanged.
  test.skip(testInfo.project.name === 'mobile', 'desktop/tablet only')
  await page.goto('/')
  await expect(page.locator('.site-header .burger')).toBeHidden()
  const nav = page.locator('.site-header nav[aria-label="Main"]')
  await expect(nav).toBeVisible()
  await expect(page.locator('.site-header .barInner .signin')).toHaveText('Sign in')
  await expect(page.locator('.site-header .barInner .cta')).toHaveText('Create account')
  const brand = await page.locator('.site-header .brand').boundingBox()
  const navBox = await nav.boundingBox()
  const account = await page.locator('.site-header .account').boundingBox()
  expect(navBox!.x).toBeGreaterThan(brand!.x + brand!.width - 1)
  expect(account!.x).toBeGreaterThan(navBox!.x + navBox!.width - 1)
})

test('reduced motion: animations off, full heading, video paused, static placeholder', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  await page.route('**staging.essexfr.org**', (r) => r.abort())
  await page.goto('http://127.0.0.1:4321/')
  // full heading at once — no per-letter spans
  await expect(page.locator('h1 .blur-letter')).toHaveCount(0)
  await expect(page.locator('h1 .type-live')).toHaveText('Find your ancestors behind the records.')
  const anim = await page.locator('h1 .type-live').evaluate((el) => getComputedStyle(el).animationName)
  expect(anim).toBe('none')
  // video does not autoplay
  const v = page.locator('.hero-bg-video')
  expect(await v.evaluate((el: HTMLVideoElement) => el.paused)).toBe(true)
  await expect(v).not.toHaveAttribute('autoplay', /.*/)
  await expect(page.locator('.hero-video-toggle')).toHaveAttribute('aria-label', /Play hero video/)
  // static placeholder
  await expect(page.locator('#q')).toHaveAttribute('placeholder', 'Surname, parish or place…')
  // no auto-rotate; content visible
  await page.waitForTimeout(5600)
  await expect(page.locator('.feature-viewport')).toHaveAttribute('data-index', '0')
  await expect(page.locator('.section.family')).toHaveCSS('opacity', '1')
  await ctx.close()
})

test('content visible without JS where the mockup is', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false })
  const page = await ctx.newPage()
  await page.goto('http://127.0.0.1:4321/')
  await expect(page.getByRole('heading', { level: 1, name: 'Find your ancestors behind the records.' })).toBeVisible()
  await expect(page.locator('.section.family')).toBeVisible()
  await expect(page.locator('.feature-slide').first()).toBeVisible()
  await expect(page.locator('.feature-slide').nth(1)).toBeHidden()
  await ctx.close()
})

test('no horizontal overflow', async ({ page }) => {
  await page.goto('/')
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(1)
})
