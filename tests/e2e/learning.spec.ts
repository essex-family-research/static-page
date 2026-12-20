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

test('historical image: bottom overlay, details popover, lightbox (old component)', async ({ page }) => {
  await page.goto('/learning/catholic-history/')
  const fig = page.locator('[data-hist-fig]').first()
  const overlay = fig.locator('.fig-overlay')
  await expect(overlay).toBeAttached()
  await expect(fig.locator('.fig-overlay-title')).toContainText('Ingatestone Hall')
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
  // hover shows the Image details popover
  await fig.hover()
  const details = fig.locator('.fig-details')
  await expect(details).toBeVisible()
  await expect(details.locator('.fig-details-eyebrow')).toHaveText('Image details')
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
