import { test, expect } from '@playwright/test'

// Brave mobile regression guard (same-origin media): page images must be
// same-origin /media/astro-public/... — proxied by scripts/serve-built.mjs to
// R2 exactly like worker.mjs — never cross-origin public-media URLs, and
// every one must actually decode after a full scroll-through. og/twitter
// images deliberately stay absolute for social crawlers.

const PAGES = ['/mysteries/', '/', '/learning/catholic-history/'] as const

for (const path of PAGES) {
  test(`same-origin media: ${path} has no cross-origin images and all /media/ images decode`, async ({ page }) => {
    await page.goto(path)
    // scroll the full page so lazy images enter the viewport and load
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 700) {
        scrollTo(0, y)
        await new Promise((r) => setTimeout(r, 60))
      }
      scrollTo(0, 0)
    })
    await expect(page.locator('img[src*="public-media"]')).toHaveCount(0)
    const imgs = page.locator('img[src^="/media/"]')
    const n = await imgs.count()
    expect(n, `${path} should show same-origin media images`).toBeGreaterThan(0)
    // Related-carousel slides stay display:none (and so unfetched) until the
    // slideshow rotates them in — flip anything still unloaded to eager so
    // every same-origin URL is fetched and decoded here.
    await imgs.evaluateAll((els: HTMLImageElement[]) => {
      for (const e of els) {
        if (e.complete && e.naturalWidth > 0) continue
        e.setAttribute('loading', 'eager')
        const src = e.getAttribute('src')
        if (src) e.setAttribute('src', src)
      }
    })
    // wait until every same-origin image decodes
    await expect
      .poll(() => imgs.evaluateAll((els: HTMLImageElement[]) => els
        .filter((e) => !(e.complete && e.naturalWidth > 0))
        .map((e) => e.getAttribute('src'))),
      { timeout: 20_000 })
      .toEqual([])
    // og:image stays ABSOLUTE (social crawlers), pointing at the R2 object
    await expect(page.locator('meta[property="og:image"]'))
      .toHaveAttribute('content', /^https:\/\/public-media\.essexfr\.org\/media\/astro-public\//)
    await expect(page.locator('meta[name="twitter:image"]'))
      .toHaveAttribute('content', /^https:\/\/public-media\.essexfr\.org\/media\/astro-public\//)
  })
}

test('mysteries hero image src is exactly the same-origin /media/ URL', async ({ page }) => {
  await page.goto('/mysteries/')
  await expect(page.locator('.m-hero-figure img'))
    .toHaveAttribute('src', '/media/astro-public/home/mysteries-hero.webp')
})
