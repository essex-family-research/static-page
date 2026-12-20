import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.beforeEach(async ({ page }) => {
  await page.route('**staging.essexfr.org**', (r) => r.abort())
})

test('learning index lists 15 articles across 3 sections', async ({ page }) => {
  await page.goto('/learning/')
  await expect(page.getByRole('heading', { name: /Guides that turn records/ })).toBeAttached()
  for (const label of ['Library of Nonconformity', 'Research Strategies', 'Surnames'])
    await expect(page.locator(`section[aria-label="${label}"]`)).toBeAttached()
  await expect(page.locator('.learn-card')).toHaveCount(15)
  await expect(page.locator('a[href="/learning/acts-of-parliament/"]').first()).toBeAttached()
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://essexfr.org/learning/')
  // menubar Learning/Mysteries are internal now
  await expect(page.locator('nav.site-nav a[href="/learning/"]')).toBeAttached()
  await expect(page.locator('nav.site-nav a[href="/mysteries/"]')).toBeAttached()
})

test('article renders body, figures, references and OG tags', async ({ page }) => {
  await page.goto('/learning/catholic-history/')
  await expect(page.locator('h1')).toContainText('Catholic History in Essex')
  await expect(page.locator('.article-body p').first()).toBeAttached()
  await expect(page.locator('.article .fig img').first()).toBeAttached()
  await expect(page.locator('.source-list li').first()).toBeAttached()
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article')
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
    'content', 'https://essexfr.org/learning/catholic-history/')
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content', /public-media\.essexfr\.org\/media\/staging\/astro-public\/learning\/.+\.webp$/)
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image')
  // internal cross-link rewritten
  await expect(page.locator('.article-body a[href="/learning/acts-of-parliament/"]').first()).toBeAttached()
  // first image actually loads from R2
  await expect.poll(() =>
    page.locator('.article .fig img').first().evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0),
  ).toBe(true)
})

test('acts of parliament page is flagged and sourced', async ({ page }) => {
  await page.goto('/learning/acts-of-parliament/')
  await expect(page.locator('h1')).toContainText('Acts of Parliament')
  await expect(page.locator('.source-note')).toContainText('Payload CMS')
  await expect(page.locator('.fig-pair img')).toHaveCount(4)
})

test('surname article renders table and pie chart', async ({ page }) => {
  await page.goto('/learning/geography-of-the-wiffen-surname/')
  await expect(page.locator('table').first()).toBeAttached()
  await expect(page.locator('.pie')).toBeAttached()
  await expect(page.locator('.pie-legend li').first()).toContainText('Essex')
})

test('mysteries page renders cases, generations and downloads', async ({ page }) => {
  await page.goto('/mysteries/')
  await expect(page.locator('h1')).toHaveAttribute('aria-label', 'Questions Without Answers, Not Yet')
  await expect(page.locator('.case')).toHaveCount(5)
  await expect(page.locator('.gen-card')).toHaveCount(4)
  await expect(page.getByText('The Little Black Book').first()).toBeAttached()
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
  expect(manifest.items).toHaveLength(17)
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

test('historical image: title-only overlay, details popover, lightbox (old component)', async ({ page }) => {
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
    return { bg: cs.backgroundImage, color: cs.color, align: cs.textAlign, font: cs.fontFamily }
  })
  expect(ovStyle.bg).toContain('linear-gradient')
  expect(ovStyle.color).toBe('rgb(255, 255, 255)')
  expect(ovStyle.align).toBe('center')
  expect(ovStyle.font.toLowerCase()).toMatch(/georgia|serif/)
  // popover hidden before hover; hover shows eyebrow, title, description, source
  await expect(details).toBeHidden()
  await fig.hover()
  await expect(details).toBeVisible()
  await expect(details.locator('.fig-details-eyebrow')).toHaveText('Image details')
  await expect(details.locator('.fig-details-title')).toContainText('Ingatestone Hall')
  await expect(details.locator('.fig-details-context')).toContainText('centre of Catholic life')
  await expect(details.locator('.fig-details-source')).toContainText('Source')
  await expect(fig.locator('.fig-trigger')).toHaveAttribute('aria-expanded', 'true')
  // click opens lightbox, Escape closes and restores focus
  await fig.locator('.fig-trigger').click()
  const lightbox = page.locator('[data-testid="image-lightbox"]')
  await expect(lightbox).toBeVisible()
  await expect(page.locator('.lightbox-close')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(lightbox).toBeHidden()
  await expect(fig.locator('.fig-trigger')).toBeFocused()
  // keyboard: focus opens details, Escape closes
  await page.locator('body').click({ position: { x: 5, y: 5 } })
  await fig.locator('.fig-trigger').focus()
  await expect(details).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(details).toBeHidden()
})

test('image details popover: burgundy source link; Escape returns focus without reopen', async ({ page }) => {
  await page.goto('/learning/catholic-history/')
  // the figure that credits a linked source (John S. Turner / Geograph)
  const fig = page.locator('[data-hist-fig]:has(.fig-details-source a)').first()
  await expect(fig).toHaveCount(1)
  const trigger = fig.locator('.fig-trigger')
  const details = fig.locator('.fig-details')
  await fig.hover()
  await expect(details).toBeVisible()
  await expect(details.locator('.fig-details-eyebrow')).toHaveText('Image details')
  await expect(details.locator('.fig-details-title')).toContainText('Ingatestone Hall')
  await expect(details.locator('.fig-details-context')).not.toBeEmpty()
  const link = details.locator('.fig-details-source a')
  await expect(link).toBeVisible()
  await expect(link).toHaveAttribute('href', /^https:\/\/commons\.wikimedia\.org\//)
  // Michael's reference: burgundy italic underlined source link
  const linkStyle = await link.evaluate((el) => {
    const cs = getComputedStyle(el)
    return { color: cs.color, style: cs.fontStyle, deco: cs.textDecorationLine }
  })
  expect(linkStyle.color).toBe('rgb(153, 26, 47)')
  expect(linkStyle.style).toBe('italic')
  expect(linkStyle.deco).toContain('underline')
  // keyboard: focus inside the popover, Escape closes and returns focus to
  // the trigger without reopening the popover
  await trigger.focus()
  await expect(details).toBeVisible()
  await link.focus()
  await page.keyboard.press('Escape')
  await expect(details).toBeHidden()
  await expect(trigger).toBeFocused()
  await expect(details).toBeHidden()
})

test.describe('coarse pointer (touch) figure behaviour', () => {
  test.use({ hasTouch: true })
  test('first tap opens popover without lightbox; outside tap closes; second tap opens lightbox', async ({ page, hasTouch }) => {
    test.skip(!hasTouch || (page.viewportSize()?.width ?? 1280) > 760, 'phone touch viewport only')
    await page.goto('/learning/catholic-history/')
    const fig = page.locator('[data-hist-fig]').first()
    const trigger = fig.locator('.fig-trigger')
    const details = fig.locator('.fig-details')
    const lightbox = page.locator('[data-testid="image-lightbox"]')
    await expect(details).toBeHidden()
    await trigger.scrollIntoViewIfNeeded()
    const box = (await trigger.boundingBox())!
    const cx = box.x + box.width / 2
    const cy = box.y + box.height / 2
    // first tap: popover opens, lightbox does not
    await page.touchscreen.tap(cx, cy)
    await expect(details).toBeVisible()
    await expect(lightbox).toBeHidden()
    // tapping outside closes the popover (left gutter, clear of every figure)
    await page.touchscreen.tap(5, Math.floor(page.viewportSize()!.height * 0.6))
    await expect(details).toBeHidden()
    // tapping the trigger again reopens just the popover...
    await page.touchscreen.tap(cx, cy)
    await expect(details).toBeVisible()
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
    await fig.hover()
    await expect(details).toBeVisible()
    const box = (await details.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(vw + 1)
    // the clamp keeps an 8px viewport margin (1px tolerance for subpixels)
    expect(box.x).toBeGreaterThanOrEqual(7)
    expect(box.x + box.width).toBeLessThanOrEqual(vw - 7)
    await page.keyboard.press('Escape')
    await expect(details).toBeHidden()
  }
})

test('every article has a hero; sources numbered; related slideshow of 3', async ({ page }) => {
  for (const slug of ['protestant-tradition', 'geography-of-the-wood-surname', 'honorable-mention']) {
    await page.goto(`/learning/${slug}/`)
    await expect(page.locator('.article-head [data-hist-fig] img')).toBeAttached()
  }
  await page.goto('/learning/dissenting-voices/')
  await expect(page.getByRole('heading', { name: 'Sources & references' })).toBeAttached()
  const firstSource = page.locator('.source-list li').first()
  await expect(firstSource.locator('.source-num')).toHaveText('[1]')
  const align = await page.locator('.sources').evaluate((el) => getComputedStyle(el).textAlign)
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

test('term popover on dotted underlined terms', async ({ page }) => {
  await page.goto('/learning/explore-nonconformity-in-essex/')
  const term = page.locator('[data-term-popover]').first()
  await expect(term).toBeAttached()
  await term.hover()
  const pop = page.locator('.term-popover')
  await expect(pop).toBeVisible()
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
  // hover opens the reference card
  const pop = page.locator('.term-popover')
  await expect(pop).toBeHidden()
  await term.hover()
  await expect(pop).toBeVisible()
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
  await bare.hover()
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
  await withImg.hover()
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
