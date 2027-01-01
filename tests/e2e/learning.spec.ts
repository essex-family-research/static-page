import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.beforeEach(async ({ page }) => {
  await page.route('**staging.essexfr.org**', (r) => r.abort())
})

test('learning index lists 21 articles across 3 sections', async ({ page }) => {
  await page.goto('/learning/')
  await expect(page.getByRole('heading', { name: /Guides that turn records/ })).toBeAttached()
  for (const label of ['Library of Nonconformity', 'Research Strategies', 'Surnames'])
    await expect(page.locator(`section[aria-label="${label}"]`)).toBeAttached()
  await expect(page.locator('.learn-card')).toHaveCount(21)
  await expect(page.locator('a[href="/learning/acts-of-parliament/"]').first()).toBeAttached()
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://essexfr.org/learning/')
  // menubar Learning/Mysteries are internal now (v11: Mysteries is a
  // dropdown trigger whose panel carries the /mysteries/ link)
  await expect(page.locator('header.site-header nav a[href="/learning/"]')).toBeAttached()
  await expect(page.locator('header.site-header nav button[data-menu="mysteries"]')).toBeAttached()
  await expect(page.locator('header.site-header a[href="/mysteries/"]').first()).toBeAttached()
})

test('article renders body, figures, references and OG tags', async ({ page }) => {
  await page.goto('/learning/catholic-history/')
  await expect(page.locator('h1')).toContainText('Catholic History in Essex')
  await expect(page.locator('.article-body p').first()).toBeAttached()
  await expect(page.locator('.article .fig img').first()).toBeAttached()
  await expect(page.locator('.reference-entry').first()).toBeAttached()
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article')
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
    'content', 'https://essexfr.org/learning/catholic-history/')
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content', /public-media\.essexfr\.org\/media\/astro-public\/learning\/.+\.webp$/)
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image')
  // internal cross-link rewritten
  await expect(page.locator('.article-body a[href="/learning/acts-of-parliament/"]').first()).toBeAttached()
  // first image actually loads from R2
  await expect.poll(() =>
    page.locator('.article .fig img').first().evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0),
  ).toBe(true)
})

test('acts of parliament page renders portraits without the editorial note', async ({ page }) => {
  await page.goto('/learning/acts-of-parliament/')
  await expect(page.locator('h1')).toContainText('Acts of Parliament')
  await expect(page.locator('.source-note')).toHaveCount(0)
  await expect(page.locator('.fig-pair img')).toHaveCount(4)
})

test('surname article renders table and pie chart', async ({ page }) => {
  await page.goto('/learning/geography-of-the-wiffen-surname/')
  await expect(page.locator('table').first()).toBeAttached()
  await expect(page.locator('.pie')).toBeAttached()
  await expect(page.locator('.pie-legend li').first()).toContainText('Essex')
})

test('mysteries page renders the approved v43 sections and downloads', async ({ page }) => {
  await page.goto('/mysteries/')
  await expect(page.locator('h1')).toHaveText('Mysteries')
  await expect(page.locator('div.mysteries-page > section.m-sec')).toHaveCount(5)
  await expect(page.locator('.report-block')).toHaveCount(6)
  await expect(page.locator('table.dl .dl-btn').first())
    .toHaveAttribute('href', 'https://woodsurnameofessex.com/download/direct-line/')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://essexfr.org/mysteries/')
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /^https:\/\//)
})

test('sitemap and content manifest are emitted', async ({ page }) => {
  const sitemap = await page.request.get('/sitemap.xml')
  expect(sitemap.ok()).toBe(true)
  const xml = await sitemap.text()
  expect(xml).toContain('https://essexfr.org/learning/catholic-history/')
  expect(xml).toContain('https://essexfr.org/mysteries/')
  const manifestRes = await page.request.get('/content-manifest.json')
  expect(manifestRes.ok()).toBe(true)
  const manifest = await manifestRes.json()
  expect(manifest.schemaVersion).toBe(1)
  expect(manifest.items).toHaveLength(23)
})

for (const path of ['/learning/', '/learning/petre-family/', '/mysteries/']) {
  test(`no horizontal overflow + images fit viewport: ${path}`, async ({ page }) => {
    await page.goto(path)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    const imgOverflow = await page.evaluate(() =>
      [...document.images].every((i) => i.getBoundingClientRect().width <= innerWidth + 1))
    expect(imgOverflow).toBe(true)
    expect(await page.locator('img:not([alt])').count()).toBe(0)
    await expect(page.locator('h1')).toHaveCount(1)
  })
}

test('accessibility: no serious/critical axe violations on learning + mysteries', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const path of ['/learning/', '/learning/catholic-parishes/', '/mysteries/']) {
    await page.goto(path)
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
    expect(bad.map((v) => `${path} ${v.id}: ${v.help}`)).toEqual([])
  }
})

test('historical image: overlay title on the image, hover-open details popover, lightbox (mockup v4)', async ({ page }) => {
  await page.goto('/learning/catholic-history/')
  const fig = page.locator('[data-hist-fig]').first()
  const overlay = fig.locator('.fig-overlay')
  const details = fig.locator('.fig-details')
  await expect(overlay).toBeAttached()
  await expect(fig.locator('.fig-overlay-title')).toContainText('Ingatestone Hall')
  // the overlay carries the title ONLY — no description, no source
  await expect(overlay).not.toContainText('centre of Catholic life')
  await expect(overlay).not.toContainText('Source')
  await expect(fig.locator('.fig-overlay-desc')).toHaveCount(0)
  await expect(fig.locator('.fig-overlay-source')).toHaveCount(0)
  // overlay sits at the bottom of the image, centred white serif on gradient
  const figBox = await fig.locator('.fig-frame').boundingBox()
  const ovBox = await overlay.boundingBox()
  expect(Math.abs(ovBox!.y + ovBox!.height - (figBox!.y + figBox!.height))).toBeLessThanOrEqual(2)
  const ovStyle = await overlay.evaluate((el) => {
    const cs = getComputedStyle(el)
    return {
      bg: cs.backgroundImage,
      color: cs.color,
      align: cs.textAlign,
      font: cs.fontFamily,
      pos: cs.position,
      pad: cs.padding,
      radius: cs.borderRadius,
      pe: cs.pointerEvents,
      titleSize: getComputedStyle(el.querySelector('.fig-overlay-title')!).fontSize,
      titleWeight: getComputedStyle(el.querySelector('.fig-overlay-title')!).fontWeight,
    }
  })
  // mockup v4 overlay values: absolute, bottom 0, 34/16/12 padding, 14px
  // bottom corners, 17px/500 white centred title on a bottom gradient
  expect(ovStyle.pos).toBe('absolute')
  expect(ovStyle.bg).toContain('linear-gradient')
  expect(ovStyle.color).toBe('rgb(255, 255, 255)')
  expect(ovStyle.align).toBe('center')
  expect(ovStyle.font.toLowerCase()).toMatch(/georgia|serif/)
  expect(ovStyle.pad).toBe('34px 16px 12px')
  expect(ovStyle.radius).toBe('0px 0px 14px 14px')
  expect(ovStyle.pe).toBe('none')
  expect(ovStyle.titleSize).toBe('17px')
  expect(ovStyle.titleWeight).toBe('500')
  // the title STAYS overlaid on the image — no plain visual caption under it
  await expect(fig.locator('figcaption:not(.sr-only)')).toHaveCount(0)

  // mockup v4: hidden at rest, OPEN on hover, closes when the mouse leaves
  await expect(details).toHaveCSS('opacity', '0')
  await expect(fig.locator('.fig-trigger')).toHaveAttribute('aria-expanded', 'false')
  await fig.hover()
  await expect(details).toHaveCSS('opacity', '1')
  await expect(details.locator('.fig-details-eyebrow')).toHaveText('Image details')
  await expect(details.locator('.fig-details-eyebrow')).toHaveCSS('font-size', '12px')
  await expect(details.locator('.fig-details-eyebrow')).toHaveCSS('font-weight', '700')
  await expect(details.locator('.fig-details-eyebrow')).toHaveCSS('letter-spacing', '1.44px')
  await expect(details.locator('.fig-details-eyebrow')).toHaveCSS('text-transform', 'uppercase')
  await expect(details.locator('.fig-details-title')).toContainText('Ingatestone Hall')
  await expect(details.locator('.fig-details-title')).toHaveCSS('font-size', '21px')
  await expect(details.locator('.fig-details-context')).toContainText('centre of Catholic life')
  await expect(details.locator('.fig-details-context')).toHaveCSS('font-size', '15.5px')
  await expect(details.locator('.fig-details-source')).toContainText('Source')
  await expect(details.locator('.fig-details-source')).toHaveCSS('font-size', '15.5px')
  await expect(fig.locator('.fig-trigger')).toHaveAttribute('aria-expanded', 'true')
  // the card renders directly BELOW the image at the figure's full width
  const dbox = (await details.boundingBox())!
  const fbox = (await fig.boundingBox())!
  expect(Math.abs(dbox.x - fbox.x)).toBeLessThanOrEqual(2)
  expect(Math.round(dbox.width)).toBe(Math.round(fbox.width))
  expect(dbox.y).toBeGreaterThanOrEqual(fbox.y + fbox.height + 8)
  // mouse-leave closes it (original grace, then the .22s fade)
  await page.mouse.move(5, 5)
  await expect(details).toHaveCSS('opacity', '0', { timeout: 2500 })
  await expect(fig.locator('.fig-trigger')).toHaveAttribute('aria-expanded', 'false')

  // keyboard focus opens it again (original behaviour restored)
  await fig.locator('.fig-trigger').focus()
  await expect(details).toHaveCSS('opacity', '1')
  // an explicit click opens the details popover together with the lightbox
  await fig.locator('.fig-trigger').click()
  const lightbox = page.locator('[data-testid="image-lightbox"]')
  await expect(lightbox).toBeVisible()
  await expect(page.locator('.lightbox-close')).toBeFocused()
  await expect(details).toHaveCSS('opacity', '1')
  // Escape closes the lightbox first and restores focus; the details
  // popover the hover/click opened remains until its own explicit close
  await page.keyboard.press('Escape')
  await expect(lightbox).toBeHidden()
  await expect(fig.locator('.fig-trigger')).toBeFocused()
  await expect(details).toHaveCSS('opacity', '1')
  // second Escape closes the details popover (even with the pointer on it)
  await page.keyboard.press('Escape')
  await expect(details).toHaveCSS('opacity', '0')
  await expect(fig.locator('.fig-trigger')).toHaveAttribute('aria-expanded', 'false')
})

test('image details popover: burgundy source link; Escape returns focus without reopen', async ({ page }) => {
  await page.goto('/learning/catholic-history/')
  // the figure that credits a linked source (John S. Turner / Geograph)
  const fig = page.locator('[data-hist-fig]:has(.fig-details-source a)').first()
  await expect(fig).toHaveCount(1)
  const trigger = fig.locator('.fig-trigger')
  const details = fig.locator('.fig-details')
  // hover opens the popover directly below the image
  await expect(details).toHaveCSS('opacity', '0')
  await fig.hover()
  await expect(details).toHaveCSS('opacity', '1')
  await expect(details.locator('.fig-details-eyebrow')).toHaveText('Image details')
  await expect(details.locator('.fig-details-title')).toContainText('Ingatestone Hall')
  await expect(details.locator('.fig-details-context')).not.toBeEmpty()
  const link = details.locator('.fig-details-source a')
  await expect(link).toBeVisible()
  await expect(link).toHaveAttribute('href', /^https:\/\/commons\.wikimedia\.org\//)
  // Michael's reference: burgundy italic underlined source link at 15.5px
  const linkStyle = await link.evaluate((el) => {
    const cs = getComputedStyle(el)
    return { color: cs.color, style: cs.fontStyle, deco: cs.textDecorationLine, weight: cs.fontWeight, size: cs.fontSize }
  })
  expect(linkStyle.color).toBe('rgb(153, 26, 47)')
  expect(linkStyle.style).toBe('italic')
  expect(linkStyle.deco).toContain('underline')
  expect(linkStyle.weight).toBe('600')
  expect(linkStyle.size).toBe('15.5px')
  // keyboard: focus inside the popover, Escape closes and returns focus to
  // the trigger without reopening the popover
  await link.focus()
  await page.keyboard.press('Escape')
  await expect(details).toHaveCSS('opacity', '0')
  await expect(trigger).toBeFocused()
  // stays closed — Escape closed it and nothing re-opens it without hover
  await page.waitForTimeout(400)
  await expect(details).toHaveCSS('opacity', '0')
})

test.describe('coarse pointer (touch) figure behaviour', () => {
  test.use({ hasTouch: true })
  test('tap toggles the popover (.open class) without lightbox; outside tap closes; further tap opens lightbox', async ({ page, hasTouch }) => {
    test.skip(!hasTouch || (page.viewportSize()?.width ?? 1280) > 760, 'phone touch viewport only')
    await page.goto('/learning/catholic-history/')
    const fig = page.locator('[data-hist-fig]').first()
    const trigger = fig.locator('.fig-trigger')
    const details = fig.locator('.fig-details')
    const lightbox = page.locator('[data-testid="image-lightbox"]')
    // hidden at rest (opacity-driven, mockup v4)
    await expect(details).toHaveCSS('opacity', '0')
    await trigger.scrollIntoViewIfNeeded()
    const box = (await trigger.boundingBox())!
    const cx = box.x + box.width / 2
    const cy = box.y + box.height / 2
    // first tap: popover opens AND the mockup's .open class is toggled on,
    // lightbox does not open
    await page.touchscreen.tap(cx, cy)
    await expect(details).toHaveCSS('opacity', '1')
    await expect(fig).toHaveClass(/open/)
    await expect(details.locator('.fig-details-eyebrow')).toHaveText('Image details')
    await expect(lightbox).toBeHidden()
    // tapping outside closes the popover (left gutter, clear of every figure)
    // and clears .open so the class never disagrees with the open state
    await page.touchscreen.tap(5, Math.floor(page.viewportSize()!.height * 0.6))
    await expect(details).toHaveCSS('opacity', '0')
    await expect(fig).not.toHaveClass(/open/)
    // tapping the trigger again reopens just the popover...
    await page.touchscreen.tap(cx, cy)
    await expect(details).toHaveCSS('opacity', '1')
    await expect(fig).toHaveClass(/open/)
    await expect(lightbox).toBeHidden()
    // ...and a further tap while it is open opens the lightbox
    await page.touchscreen.tap(cx, cy)
    await expect(lightbox).toBeVisible()
  })
})

test('image details popover stays within the viewport at every figure', async ({ page }) => {
  await page.goto('/learning/catholic-history/')
  const vw = page.viewportSize()!.width
  const figs = page.locator('[data-hist-fig]')
  const count = await figs.count()
  expect(count).toBeGreaterThanOrEqual(5)
  for (let i = 0; i < count; i++) {
    const fig = figs.nth(i)
    const details = fig.locator('.fig-details')
    if ((await details.count()) === 0) continue
    await fig.scrollIntoViewIfNeeded()
    await expect(details).toHaveCSS('opacity', '0')
    // hover opens the card directly below the image
    await fig.hover()
    await expect(details).toHaveCSS('opacity', '1')
    const box = (await details.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(vw + 1)
    // the full-width card inherits the figure's own gutters (>=16px)
    expect(box.x).toBeGreaterThanOrEqual(7)
    expect(box.x + box.width).toBeLessThanOrEqual(vw - 7)
    // leaving the figure closes it again
    await page.mouse.move(5, 5)
    await expect(details).toHaveCSS('opacity', '0', { timeout: 2500 })
  }
})

test('every article has a hero; references numbered; related slideshow of 3', async ({ page }) => {
  for (const slug of ['protestant-tradition', 'geography-of-the-wood-surname', 'honorable-mention']) {
    await page.goto(`/learning/${slug}/`)
    await expect(page.locator('.article-head [data-hist-fig] img')).toBeAttached()
  }
  await page.goto('/learning/dissenting-voices/')
  await expect(page.getByRole('heading', { name: 'References' })).toBeAttached()
  const firstSource = page.locator('.reference-entry').first()
  await expect(firstSource.locator('.reference-link')).toHaveText(/^\[1\] /)
  const align = await page.locator('.references-section').evaluate((el) => getComputedStyle(el).textAlign)
  expect(align).toBe('left')
  // citation marker jumps to matching numbered entry
  const marker = page.locator('sup.cite a').first()
  const href = await marker.getAttribute('href')
  expect(href).toMatch(/^#source-citation-/)
  await expect(page.locator(href!)).toBeAttached()
  // related: pool > 3, exactly 3 visible in the slideshow window (desktop)
  const cards = page.locator('.related-card')
  expect(await cards.count()).toBeGreaterThan(3)
  const box = await page.locator('.related-slideshow').boundingBox()
  const first = await cards.first().boundingBox()
  if (page.viewportSize()!.width > 760) {
    // desktop/tablet: 3 (or 2) cards visible in the slideshow window
    expect(first!.width).toBeLessThan(box!.width / 2)
  } else {
    // mobile: horizontal rows with a small circular thumbnail before the title
    const thumb = await cards.first().locator('.learn-card-img').boundingBox()
    expect(Math.round(thumb!.width)).toBe(56)
    expect(Math.round(thumb!.height)).toBe(56)
    const radius = await cards.first().locator('.learn-card-img')
      .evaluate((el) => getComputedStyle(el).borderRadius)
    expect(radius).toContain('50%')
    const titleBox = await cards.first().locator('h3').boundingBox()
    expect(thumb!.x).toBeLessThan(titleBox!.x)
  }
})

test('references end-matter matches the reference: kickers, notes, [n] entries, modest gaps', async ({ page }) => {
  await page.goto('/learning/church-attendance-and-its-social-network/')
  const section = page.locator('.references-section')
  await expect(section).toHaveCount(1)
  await expect(section).toHaveAttribute('aria-label', 'References')
  // h2 "References": serif, bold, left, solid black, NO AnimTitle/animation
  const heading = section.getByRole('heading', { name: 'References' })
  await expect(heading).toHaveCount(1)
  await expect(heading).not.toHaveClass(/anim/)
  await expect(heading).not.toHaveAttribute('data-anim-title')
  const h = await heading.evaluate((el) => {
    const cs = getComputedStyle(el)
    return {
      font: cs.fontFamily.toLowerCase(), align: cs.textAlign, color: cs.color,
      weight: Number(cs.fontWeight), size: parseFloat(cs.fontSize),
    }
  })
  expect(h.font).toMatch(/georgia|serif/)
  expect(h.align).toBe('left')
  expect(h.color).toBe('rgb(0, 0, 0)')
  expect(h.weight).toBeGreaterThanOrEqual(700)
  expect(h.size).toBeGreaterThanOrEqual(25)
  expect(h.size).toBeLessThanOrEqual(31)
  // both burgundy letterspaced uppercase kickers
  const kickers = section.locator('.references-kicker')
  await expect(kickers).toHaveCount(2)
  await expect(kickers.nth(0)).toHaveText('Editorial verification notes')
  await expect(kickers.nth(1)).toHaveText('Independent supporting sources')
  const k = await kickers.first().evaluate((el) => {
    const cs = getComputedStyle(el)
    return {
      color: cs.color, transform: cs.textTransform, weight: Number(cs.fontWeight),
      size: parseFloat(cs.fontSize), tracking: parseFloat(cs.letterSpacing),
    }
  })
  expect(k.color).toBe('rgb(153, 26, 47)')
  expect(k.transform).toBe('uppercase')
  expect(k.weight).toBeGreaterThanOrEqual(600)
  expect(k.size).toBeLessThanOrEqual(13)
  expect(k.tracking).toBeGreaterThan(0)
  // 6 editorial verification notes: plain "1." numbering, no cards
  const notes = section.locator('.editorial-notes-list li')
  await expect(notes).toHaveCount(6)
  await expect(notes.nth(0)).toContainText('The original article is preserved.')
  expect(await section.locator('.editorial-notes-list')
    .evaluate((el) => getComputedStyle(el).listStyleType)).toBe('decimal')
  // 6 supporting entries: [n] burgundy underlined link + muted description
  const entries = section.locator('.reference-entry')
  await expect(entries).toHaveCount(6)
  // citations[] never render a second list: 6 notes + 6 entries, nothing else
  await expect(section.locator('li')).toHaveCount(12)
  await expect(page.locator('.source-list')).toHaveCount(0)
  await expect(page.locator('.source-num')).toHaveCount(0)
  const first = entries.first()
  const link = first.locator('a.reference-link')
  await expect(link).toHaveText('[1] The National Archives — Nonconformists')
  await expect(link).toHaveAttribute(
    'href', 'https://www.nationalarchives.gov.uk/help-with-your-research/research-guides/nonconformists/')
  await expect(link).toHaveAttribute('target', '_blank')
  await expect(link).toHaveAttribute('rel', /noopener/)
  const l = await link.evaluate((el) => {
    const cs = getComputedStyle(el)
    return { color: cs.color, deco: cs.textDecorationLine }
  })
  expect(l.color).toBe('rgb(153, 26, 47)')
  expect(l.deco).toContain('underline')
  const desc = first.locator('.reference-desc')
  await expect(desc).toHaveText('Research guide to non-parochial registers; does not establish the Wood household estimate.')
  const d = await desc.evaluate((el) => {
    const cs = getComputedStyle(el)
    return { color: cs.color, size: parseFloat(cs.fontSize) }
  })
  expect(d.color).toBe('rgb(95, 95, 100)')
  expect(d.size).toBeLessThanOrEqual(14)
  // entry i carries the citation anchor + an inner reference anchor
  await expect(first).toHaveAttribute('id', 'source-citation-1')
  await expect(first.locator('#reference-1')).toBeAttached()
  // body citation marker [1] jumps to that entry
  await expect(page.locator('sup.cite a[href="#source-citation-1"]').first()).toBeAttached()
  await expect(page.locator('#source-citation-1')).toBeAttached()
  // SPACING IS THE COMPLAINT: modest gaps with tight upper bounds so the old
  // --section-pad top+bottom stacking cannot regress.
  const gaps = await page.evaluate(() => {
    const sec = document.querySelector('.references-section')!
    const prev = sec.previousElementSibling!
    const lastBody = (prev.querySelector('.article-column') ?? prev).lastElementChild!
    const headingEl = sec.querySelector('.references-title')!
    const entryList = [...sec.querySelectorAll('.reference-entry')]
    const lastEntry = entryList[entryList.length - 1]
    const kicker = document.querySelector('.related .kicker')!
    const secBox = sec.getBoundingClientRect()
    return {
      bodyToHairline: secBox.top - lastBody.getBoundingClientRect().bottom,
      hairlineToHeading: headingEl.getBoundingClientRect().top - secBox.top,
      entryToHairline: secBox.bottom - lastEntry.getBoundingClientRect().bottom,
      hairlineToRelatedKicker: kicker.getBoundingClientRect().top - secBox.bottom,
      secPaddingTop: parseFloat(getComputedStyle(sec).paddingTop),
      relatedPaddingTop: parseFloat(getComputedStyle(document.querySelector('.article-section.related')!).paddingTop),
    }
  })
  expect(gaps.bodyToHairline).toBeGreaterThanOrEqual(28)
  expect(gaps.bodyToHairline).toBeLessThanOrEqual(58)
  expect(gaps.hairlineToHeading).toBeGreaterThanOrEqual(20)
  expect(gaps.hairlineToHeading).toBeLessThanOrEqual(56)
  expect(gaps.entryToHairline).toBeGreaterThanOrEqual(24)
  expect(gaps.entryToHairline).toBeLessThanOrEqual(48)
  expect(gaps.hairlineToRelatedKicker).toBeGreaterThanOrEqual(28)
  expect(gaps.hairlineToRelatedKicker).toBeLessThanOrEqual(60)
  // hard upper bounds: --section-pad (>= 64px) must not come back
  expect(gaps.secPaddingTop).toBeLessThanOrEqual(56)
  expect(gaps.secPaddingTop).toBeLessThan(64)
  expect(gaps.relatedPaddingTop).toBeLessThanOrEqual(64)
  // mobile: the pulled-up section must not overflow horizontally
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
})

test('term popover on dotted underlined terms (click/tap only)', async ({ page }) => {
  await page.goto('/learning/explore-nonconformity-in-essex/')
  const term = page.locator('[data-term-popover]').first()
  await expect(term).toBeAttached()
  const pop = page.locator('.term-popover')
  // hover never opens the preview card (approved mockup 2027-01-01)
  await expect(pop).toBeHidden()
  await term.hover()
  await page.waitForTimeout(400)
  await expect(pop).toBeHidden()
  // the first explicit click opens it in place, without navigating
  await term.click()
  await expect(pop).toBeVisible()
  expect(page.url()).toContain('/learning/explore-nonconformity-in-essex/')
  await expect(pop.locator('.pop-title')).not.toBeEmpty()
  await page.keyboard.press('Escape')
  await expect(pop).toBeHidden()
})

test('terms underline only the first occurrence of each entity (dissenting-voices)', async ({ page }) => {
  await page.goto('/learning/dissenting-voices/')
  const titles = await page.locator('.article-body .term-link')
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-pop-title')))
  expect(titles.length).toBeGreaterThan(5)
  // FIRST-OCCURRENCE-ONLY: every entity is a popover term exactly once;
  // later repeats in the same article render as plain text (no data attrs).
  expect(new Set(titles).size).toBe(titles.length)
  // the "Papists" entity is linked 3x with different texts (Papists / Popish /
  // Romish) — only the first occurrence is underlined/popover-enabled
  expect(titles.filter((t) => t === 'Papists')).toHaveLength(1)
  const bodyText = (await page.locator('.article-body').allInnerTexts()).join(' ')
  for (const variant of ['Papists', 'Popish', 'Romish']) expect(bodyText).toContain(variant)
  const termTexts = await page.locator('.article-body .term-link')
    .evaluateAll((els) => els.map((e) => e.textContent))
  expect(termTexts.filter((t) => ['Papists', 'Popish', 'Romish'].includes(t ?? ''))).toHaveLength(1)
})

test('term link matches the reference: body-colour text, dotted underline, popover anatomy', async ({ page }) => {
  await page.goto('/learning/explore-nonconformity-in-essex/')
  const term = page.locator('.article-body .term-link[data-pop-title="Maldon"]').first()
  await expect(term).toHaveText('Maldon')
  // body-colour text (NOT burgundy), fine burgundy dotted underline
  const style = await term.evaluate((el) => {
    const cs = getComputedStyle(el)
    return {
      color: cs.color,
      parentColor: getComputedStyle(el.parentElement!).color,
      line: cs.textDecorationLine,
      decoStyle: cs.textDecorationStyle,
      decoColor: cs.textDecorationColor,
      weight: Number(cs.fontWeight),
    }
  })
  // `color: inherit` — the link reads as the surrounding body text
  expect(style.color).toBe(style.parentColor)
  expect(style.color).not.toBe('rgb(168, 23, 53)')
  expect(style.color).not.toBe('rgb(153, 26, 47)')
  expect(style.line).toContain('underline')
  expect(style.decoStyle).toBe('dotted')
  expect(style.decoColor).toBe('rgb(153, 26, 47)')
  expect(style.weight).toBeLessThanOrEqual(500)
  // an explicit click opens the reference card (hover never does)
  const pop = page.locator('.term-popover')
  await expect(pop).toBeHidden()
  await term.hover()
  await page.waitForTimeout(300)
  await expect(pop).toBeHidden()
  await term.click()
  await expect(pop).toBeVisible()
  expect(page.url()).toContain('/learning/explore-nonconformity-in-essex/')
  await expect(pop).toHaveAttribute('role', 'dialog')
  await expect(pop).toHaveAttribute('aria-label', 'Maldon')
  await expect(term).toHaveAttribute('aria-describedby', 'term-popover')
  // burgundy letterspaced uppercase kicker from the taxonomy label
  const kicker = pop.locator('.pop-eyebrow')
  await expect(kicker).toHaveText(/place/i)
  expect(await kicker.evaluate((el) => getComputedStyle(el).textTransform)).toBe('uppercase')
  expect(await kicker.evaluate((el) => getComputedStyle(el).color)).toBe('rgb(153, 26, 47)')
  // serif bold title
  await expect(pop.locator('.pop-title')).toHaveText('Maldon')
  const titleStyle = await pop.locator('.pop-title').evaluate((el) => {
    const cs = getComputedStyle(el)
    return { weight: Number(cs.fontWeight), font: cs.fontFamily.toLowerCase() }
  })
  expect(titleStyle.weight).toBeGreaterThanOrEqual(700)
  expect(titleStyle.font).toMatch(/georgia|serif/)
  await expect(pop.locator('.pop-desc')).not.toBeEmpty()
  // "Read more →" is a REAL link to the term's href (external = new tab)
  const more = pop.locator('a.pop-more')
  await expect(more).toBeVisible()
  await expect(more).toHaveAttribute('href', 'https://en.wikipedia.org/wiki/Maldon')
  await expect(more).toHaveAttribute('target', '_blank')
  await expect(more).toHaveAttribute('rel', /noopener/)
  const moreStyle = await more.evaluate((el) => {
    const cs = getComputedStyle(el)
    return { color: cs.color, style: cs.fontStyle, deco: cs.textDecorationLine }
  })
  expect(moreStyle.color).toBe('rgb(153, 26, 47)')
  expect(moreStyle.style).toBe('italic')
  expect(moreStyle.deco).toContain('underline')
  // small landscape thumbnail at the RIGHT of the text block
  expect(await pop.locator('.pop-row').evaluate((el) => getComputedStyle(el).display)).toBe('flex')
  const thumb = pop.locator('img.pop-thumb')
  await expect(thumb).toBeVisible()
  await expect(thumb).toHaveAttribute('src', /Maldon/)
  const mainBox = await pop.locator('.pop-main').boundingBox()
  const thumbBox = await thumb.boundingBox()
  expect(thumbBox!.x).toBeGreaterThanOrEqual(mainBox!.x + mainBox!.width - 1)
  expect(thumbBox!.width).toBeLessThanOrEqual(128)
  // thin divider + muted footer with the credit from the data
  await expect(pop.locator('.pop-foot')).toHaveCount(1)
  await expect(pop.locator('.pop-credit')).toHaveText('Photo credit: Wikimedia Commons')
  // Escape closes AND returns focus to the term link (without reopening)
  await page.keyboard.press('Escape')
  await expect(pop).toBeHidden()
  await expect(term).toBeFocused()
  await expect(pop).toBeHidden()
  expect(await term.getAttribute('aria-describedby')).toBeNull()
})

test('term popover has no thumbnail/credit shell when the data has none', async ({ page }) => {
  await page.goto('/learning/explore-nonconformity-in-essex/')
  const bare = page.locator('.article-body .term-link:not([data-pop-img])').first()
  await expect(bare).toBeAttached()
  await bare.click() // first activation opens the card, never navigates
  const pop = page.locator('.term-popover')
  await expect(pop).toBeVisible()
  await expect(pop.locator('.pop-title')).not.toBeEmpty()
  await expect(pop.locator('img.pop-thumb')).toHaveCount(0)
  await expect(pop.locator('.pop-foot')).toHaveCount(0)
  await expect(pop.locator('.pop-credit')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(pop).toBeHidden()
  // image but no credit (internal article preview): thumbnail, no footer
  await page.goto('/learning/catholic-history/')
  const withImg = page.locator('.article-body .term-link[data-pop-title="Acts of Parliament"]').first()
  await withImg.click()
  await expect(pop).toBeVisible()
  await expect(pop.locator('img.pop-thumb')).toBeVisible()
  await expect(pop.locator('.pop-foot')).toHaveCount(0)
})

test.describe('coarse pointer (touch) term behaviour', () => {
  test.use({ hasTouch: true })
  test('first tap opens the term popover without navigating; tap outside closes', async ({ page, hasTouch }) => {
    test.skip(!hasTouch || (page.viewportSize()?.width ?? 1280) > 760, 'phone touch viewport only')
    await page.goto('/learning/explore-nonconformity-in-essex/')
    const term = page.locator('.article-body .term-link[data-pop-title="Maldon"]').first()
    const pop = page.locator('.term-popover')
    await expect(pop).toBeHidden()
    await term.scrollIntoViewIfNeeded()
    const box = (await term.boundingBox())!
    const cx = box.x + box.width / 2
    const cy = box.y + box.height / 2
    // first tap: popover opens, the link does NOT navigate
    await page.touchscreen.tap(cx, cy)
    await expect(pop).toBeVisible()
    expect(page.url()).toContain('/learning/explore-nonconformity-in-essex/')
    await expect(pop.locator('a.pop-more')).toHaveAttribute('href', 'https://en.wikipedia.org/wiki/Maldon')
    // tapping outside closes the popover (left gutter, clear of the card)
    await page.touchscreen.tap(5, Math.floor(page.viewportSize()!.height * 0.6))
    await expect(pop).toBeHidden()
    expect(page.url()).toContain('/learning/explore-nonconformity-in-essex/')
  })
})

test('breadcrumb: left-aligned chevron trail, no duplicate eyebrow, modest gap (Michael 2026-12-20)', async ({ page }) => {
  // gapMax: content pages keep the strict <90px rule. The homepage follows the
  // later approved hero mockup (2026-12-22) where the title block is centred
  // over the full-bleed video, so "Home" legitimately sits further above the
  // H1 (measured 135–223px across viewports); the trail itself is unchanged.
  for (const [path, trail, gapMax] of [
    ['/', ['Home'], 260],
    ['/learning/', ['Home', 'Learning'], 90],
    ['/learning/catholic-history/', ['Home', 'Learning', 'Library of Nonconformity'], 90],
    ['/mysteries/', ['Home', 'Mysteries'], 90],
  ] as const) {
    await page.goto(path)
    const nav = page.locator('nav[aria-label="Breadcrumb"]')
    await expect(nav).toHaveCount(1)
    const text = (await nav.innerText()).replace(/\s+/g, ' ').trim()
    expect(text).toBe(trail.join(' › '))
    expect(text).not.toContain('/')
    await expect(nav.locator('[aria-current="page"]')).toHaveText(trail[trail.length - 1])
    const box = await nav.boundingBox()
    const h1 = await page.locator('h1').first().boundingBox()
    expect(box && h1).toBeTruthy()
    // left-aligned to the content column (not centred): starts in the left
    // half of the viewport and its text-align computes to left/start
    const vw = page.viewportSize()!.width
    expect(box!.x).toBeLessThan(vw / 2)
    const align = await nav.evaluate((el) => getComputedStyle(el).textAlign)
    expect(['left', 'start']).toContain(align)
    // modest gap to the Article Header/title, never the old huge spacing
    const gap = h1!.y - (box!.y + box!.height)
    expect(gap).toBeGreaterThan(0)
    expect(gap).toBeLessThan(gapMax)
    // no horizontal overflow from the trail
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  }
  // article: duplicate 'Learning · category' eyebrow is gone
  await page.goto('/learning/catholic-history/')
  await expect(page.locator('.article-head .kicker')).toHaveCount(0)
  // learning index: duplicate Learning kicker gone
  await page.goto('/learning/')
  await expect(page.locator('.page-hero .kicker')).toHaveCount(0)
})

test('popover completeness: every figure has details popover; church-attendance terms underlined', async ({ page }) => {
  await page.goto('/learning/church-attendance-and-its-social-network/')
  const figs = page.locator('[data-hist-fig]')
  const count = await figs.count()
  expect(count).toBeGreaterThan(0)
  for (let i = 0; i < count; i++) {
    await expect(figs.nth(i).locator('.fig-details')).toHaveCount(1)
    await expect(figs.nth(i).locator('.fig-details-source')).toHaveCount(1)
  }
  for (const term of ['Castle Hedingham', 'Coggeshall', 'Colchester', 'Maldon'])
    await expect(page.locator('.term-link', { hasText: term }).first()).toBeAttached()
})

test('article spacing: compact References-like rhythm between subtitles (Michael 2026-12-20)', async ({ page }) => {
  await page.goto('/learning/catholic-history/')
  const gaps = await page.evaluate(() => {
    const gap = (a: Element, b: Element) =>
      Math.round(b.getBoundingClientRect().top - a.getBoundingClientRect().bottom)
    const ps = [...document.querySelectorAll('.article-body > p')]
    const h2s = [...document.querySelectorAll('.article-body > h2.article-h2')]
    const pp: number[] = []
    ps.forEach((el) => { const n = el.nextElementSibling; if (n?.tagName === 'P') pp.push(gap(el, n)) })
    const pH2 = h2s.map((h) => {
      const prev = h.closest('section')?.previousElementSibling?.querySelector('.article-body')
      const last = prev ? [...prev.children].at(-1) : null
      return last ? gap(last, h) : null
    }).filter((x): x is number => x !== null)
    const h2P = h2s.map((h) => (h.nextElementSibling ? gap(h, h.nextElementSibling) : null))
      .filter((x): x is number => x !== null)
    return { pp, pH2, h2P }
  })
  expect(gaps.pp.length).toBeGreaterThan(0)
  for (const g of gaps.pp) expect(g).toBeLessThanOrEqual(20)
  expect(gaps.pH2.length).toBeGreaterThan(0)
  for (const g of gaps.pH2) { expect(g).toBeGreaterThan(24); expect(g).toBeLessThanOrEqual(64) }
  for (const g of gaps.h2P) expect(g).toBeLessThanOrEqual(26)
})

test('Research Strategies labels: Places + About Ancestors cards and article headers', async ({ page }) => {
  await page.goto('/learning/')
  const rs = page.locator('section[aria-label="Research Strategies"]')
  await expect(rs.locator('.learn-card')).toHaveCount(8)
  await expect(rs.locator('.learn-card .tag', { hasText: 'Places' })).toHaveCount(4)
  await expect(rs.locator('.learn-card .tag', { hasText: 'About Ancestors' })).toHaveCount(2)
  for (const [slug, label, title] of [
    ['stories-of-wood-families-before-1852', 'About Ancestors', 'The Stories of Wood Families Before 1852'],
    ['trades-land-and-economics', 'About Ancestors', 'Trades, Land, and Economics'],
    ['land-records', 'Places', 'Land Records'],
    ['places-of-worship-in-essex', 'Places', 'Places of Worship in Essex'],
    ['why-public-houses-matter-to-family-historians', 'Places', 'Why Public Houses Matter to Family Historians'],
    ['phillimore-atlas-and-the-borders-of-essex', 'Places', 'The Phillimore Atlas and the Borders of Essex'],
  ] as const) {
    await page.goto(`/learning/${slug}/`)
    await expect(page.locator('h1')).toContainText(title)
    await expect(page.locator('.article-label .tag')).toHaveText(label)
    await expect(page.locator('.breadcrumb')).toContainText('Research Strategies')
    await expect(page.locator('.article-head .fig img').first()).toBeAttached()
    await expect(page.locator('.references-title')).toHaveText('References')
    await expect(page.locator('.reference-entry').first()).toBeAttached()
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content', /public-media\.essexfr\.org\/media\/astro-public\/learning\/.+\.webp$/)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow, slug).toBeLessThanOrEqual(1)
  }
})

test('magazine layout: 6 Research Strategies articles alternate floated figures beside text', async ({ page }) => {
  const slugs = [
    'stories-of-wood-families-before-1852', 'trades-land-and-economics',
    'land-records', 'places-of-worship-in-essex',
    'why-public-houses-matter-to-family-historians',
    'phillimore-atlas-and-the-borders-of-essex',
  ]
  for (const slug of slugs) {
    await page.goto(`/learning/${slug}/`)
    const data = await page.evaluate(() => {
      const column = document.querySelector('.article-body')!.getBoundingClientRect()
      const figs = [...document.querySelectorAll('.article-body .fig')].map((f) => {
        const r = f.getBoundingClientRect()
        return {
          cls: f.className,
          widthRatio: r.width / column.width,
          float: getComputedStyle(f).float,
        }
      })
      return { figs, viewport: window.innerWidth }
    })
    expect(data.figs.length, slug).toBeGreaterThan(0)
    data.figs.forEach((f, i) => {
      expect(f.cls, `${slug} fig ${i}`).toContain(i % 2 === 0 ? 'fig-left' : 'fig-right')
      expect(f.cls, `${slug} fig ${i}`).not.toContain('fig-full')
      if (data.viewport > 760) {
        expect(f.float, `${slug} fig ${i}`).toBe(i % 2 === 0 ? 'left' : 'right')
        expect(f.widthRatio, `${slug} fig ${i}`).toBeLessThan(0.55)
        expect(f.widthRatio, `${slug} fig ${i}`).toBeGreaterThan(0.25)
      } else {
        expect(f.float, `${slug} fig ${i}`).toBe('none')
      }
    })
  }
})

test('standard side figures: fixed 450px column, natural uncropped aspect, 44px gutter, alternating rhythm', async ({
  page,
}) => {
  // Approved mockup v6 (Michael rule change): every in-article side figure
  // is a fixed 450px-wide column and the image renders at width 100% of it
  // with height AUTO — the full original aspect ratio, NEVER cover-cropped
  // to 3:2 (cover halved the portrait King James Bible cover). 14px radius
  // and a 44px gutter, alternating left/right down the article. Centred
  // plates (fig-center) and document scans (fig-doc) also keep their natural
  // aspect and are excluded from the column checks, as are layout 'full'
  // heroes/pairs/bios.
  await page.goto('/learning/places-of-worship-in-essex/')
  // figure images are loading="lazy": scroll through the article so every
  // one starts loading, then wait until all are decoded — their natural
  // (intrinsic) aspect must be comparable against the rendered box
  await page.evaluate(async () => {
    const step = window.innerHeight
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 60))
    }
    window.scrollTo(0, 0)
  })
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll<HTMLImageElement>('.article-body .fig .fig-frame img')].every(
        (img) => img.complete && img.naturalWidth > 0,
      ),
    undefined,
    { timeout: 20000 },
  )
  // let the magazine layout script re-measure after the image loads
  await page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  )
  const data = await page.evaluate(() => {
    const figs = [...document.querySelectorAll<HTMLElement>('.article-body .fig')].filter(
      (f) => !f.classList.contains('fig-doc'),
    )
    return figs.map((f) => {
      const frame = f.querySelector('.fig-frame')!
      const img = frame.querySelector('img')!
      const fr = frame.getBoundingClientRect()
      const ir = img.getBoundingClientRect()
      const cs = getComputedStyle(frame)
      const ics = getComputedStyle(img)
      return {
        plate: f.classList.contains('fig-center'),
        float: getComputedStyle(f).float,
        width: fr.width,
        height: fr.height,
        radius: cs.borderRadius,
        fit: ics.objectFit,
        imgW: ir.width,
        imgH: ir.height,
        // natural (uncropped) source aspect of the image itself
        natural: img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 0,
        // 44px gutter on the text side
        gutter: parseFloat(f.style.marginLeft || f.style.marginRight || '0'),
      }
    })
  })
  expect(data.length).toBeGreaterThan(0)
  const vw = (await page.viewportSize())!.width
  data.forEach((f, i) => {
    // every figure — side rail or centred plate — is uncropped: the image
    // fills its column at width 100% and the rendered height matches the
    // image's natural aspect (width / naturalAspect) within 2px
    expect(f.natural, `fig ${i} image loaded with intrinsic size`).toBeGreaterThan(0)
    expect(f.fit, `fig ${i} fit is not cover`).not.toBe('cover')
    expect(Math.abs(f.imgW - f.width), `fig ${i} image fills column width`).toBeLessThanOrEqual(1)
    expect(Math.abs(f.height - f.width / f.natural), `fig ${i} natural-aspect height`).toBeLessThanOrEqual(2)
    expect(Math.abs(f.imgH - f.height), `fig ${i} image height fills frame`).toBeLessThanOrEqual(1)
    if (vw > 760) {
      // strict alternating rhythm by document order
      expect(f.float, `fig ${i}`).toBe(i % 2 === 0 ? 'left' : 'right')
      if (f.plate) return // centred plates are not the 450px rail column
      // the standard rail column: exactly 450px wide on the desktop shell,
      // 52% capped below it, 14px radius, natural aspect, 44px gap
      if (vw >= 1000) expect(Math.round(f.width), `fig ${i} width`).toBe(450)
      else expect(f.width, `fig ${i} width`).toBeLessThanOrEqual(450)
      expect(f.radius, `fig ${i} radius`).toBe('14px')
      expect(f.gutter, `fig ${i} gutter`).toBe(44)
    } else {
      // mobile: stacked full-width column (capped at 450px), natural aspect
      expect(f.float, `fig ${i}`).toBe('none')
      if (f.plate) return
      expect(f.width, `fig ${i} width`).toBeLessThanOrEqual(450)
      expect(f.width, `fig ${i} width fits shell`).toBeGreaterThan(0)
    }
  })
})

test('section bands: strict white / #f5f5f7 alternation, white first, Related contrasts References', async ({
  page,
}) => {
  // Approved mockup 2027-01-01: backgrounds alternate consistently in
  // section order — white, band, white, band… — with no grey band landing
  // next to another grey and no white Related after white References (the
  // old parity-slot bug that produced three whites in a row).
  const WHITE = 'rgb(255, 255, 255)'
  const BAND = 'rgb(245, 245, 247)'
  await page.goto('/learning/dissenting-voices/')
  const bands = await page.evaluate(() => {
    const bg = (el: Element | null) => (el ? getComputedStyle(el).backgroundColor : '')
    const groups = [...document.querySelectorAll('.article-section:not(.related)')].map(bg)
    const refs = bg(document.querySelector('.references-section'))
    const related = bg(document.querySelector('.article-section.related'))
    return { groups, refs, related }
  })
  expect(bands.groups.length).toBeGreaterThan(1)
  // body groups: strict alternation starting white
  bands.groups.forEach((c, i) => {
    expect(c, `group ${i}`).toBe(i % 2 === 0 ? WHITE : BAND)
  })
  // References keeps its documented quiet white band…
  await expect(page.locator('.references-section')).toHaveCount(1)
  expect(bands.refs).toBe(WHITE)
  // …and Related contrasts it instead of blindly taking a parity slot
  expect(bands.related).toBe(BAND)
  // never two greys next to each other anywhere in the section order
  const order = [...bands.groups, bands.refs, bands.related]
  for (let i = 1; i < order.length; i++) {
    expect(order[i] === BAND && order[i - 1] === BAND, `sections ${i - 1}/${i}`).toBe(false)
  }
})

test('article title renders in full immediately: no per-character animation', async ({
  page,
}) => {
  await page.goto('/learning/catholic-history/')
  const h1 = page.locator('h1')
  await expect(h1).toHaveCount(1)
  await expect(h1).toContainText('Catholic History in Essex')
  // no AnimTitle wrapper, no per-character spans, no data-anim-title hook
  await expect(h1).not.toHaveClass(/anim/)
  await expect(h1).not.toHaveAttribute('data-anim-title')
  await expect(h1.locator('.ch')).toHaveCount(0)
  await expect(h1.locator('.word')).toHaveCount(0)
  // fully rendered on the very first frame (no waiting for an entrance)
  const state = await h1.evaluate((el) => ({
    opacity: getComputedStyle(el).opacity,
    text: (el.textContent ?? '').trim().length,
  }))
  expect(state.opacity).toBe('1')
  expect(state.text).toBeGreaterThan(10)
})

test('every R2 term-popover thumbnail actually loads (no broken "?" box)', async ({ page }) => {
  // Regression 2026-12-20: 47 popovers pointed at "-960.webp" R2 variants
  // that were never uploaded, rendering the blue broken-image placeholder
  // (e.g. Coggeshall / Stuart Logan CC BY-SA 2.0 in the pubs article).
  const slugs = [
    'why-public-houses-matter-to-family-historians', 'places-of-worship-in-essex',
    'land-records', 'phillimore-atlas-and-the-borders-of-essex',
    'stories-of-wood-families-before-1852', 'trades-land-and-economics',
    'explore-nonconformity-in-essex',
  ]
  const srcs = new Set<string>()
  for (const slug of slugs) {
    await page.goto(`/learning/${slug}/`)
    for (const src of await page.locator('[data-pop-img]').evaluateAll(
      (els) => els.map((e) => e.getAttribute('data-pop-img')!))) {
      if (src.startsWith('/media/')) srcs.add(src)
    }
  }
  expect(srcs.size).toBeGreaterThan(20)
  const broken = await page.evaluate(async (urls: string[]) => {
    const bad: string[] = []
    await Promise.all(urls.map((url) => new Promise<void>((resolve) => {
      const img = new Image()
      img.onload = () => { if (!img.naturalWidth) bad.push(url); resolve() }
      img.onerror = () => { bad.push(url); resolve() }
      img.src = url
    })))
    return bad
  }, [...srcs])
  expect(broken).toEqual([])
  // The exact case Michael reported: Coggeshall popover shows its photo.
  await page.goto('/learning/why-public-houses-matter-to-family-historians/')
  const term = page.locator('.article-body .term-link[data-pop-title="Coggeshall"]').first()
  await term.scrollIntoViewIfNeeded()
  await term.click() // first activation opens the card, never navigates
  const pop = page.locator('.term-popover')
  await expect(pop).toBeVisible()
  await expect(pop.locator('.pop-credit')).toHaveText('Photo credit: Stuart Logan, CC BY-SA 2.0')
  await expect.poll(() => pop.locator('img.pop-thumb')
    .evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0)
})
