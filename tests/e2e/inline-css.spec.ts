import { test, expect } from '@playwright/test'

// Regression: Brave mobile with Shields Aggressive on
// preview.essexfr.org (Cloudflare Access) rendered the page unstyled.
// The build emitted first-party /_astro/*.css files linked from the
// HTML; without the Access cookie on those subresource requests,
// Access answers 302 to its login page instead of CSS. Astro is now
// configured with build.inlineStylesheets: 'always', so styles ship
// inside the authenticated HTML document and there is no stylesheet
// subresource left to block or redirect. These tests pin that: no
// external stylesheet links, no external scripts, and real styles
// actually applied (computed style, not just markup present).

const PAGES = ['/', '/learning/', '/mysteries/']

for (const path of PAGES) {
  test(`inline CSS: ${path} has no external stylesheet or script, styles applied`, async ({ page }) => {
    await page.route('**staging.essexfr.org**', (r) => r.abort())
    const cssRequests: string[] = []
    page.on('request', (r) => {
      if (r.resourceType() === 'stylesheet') cssRequests.push(r.url())
    })
    await page.goto(path)
    await expect(page.locator('link[rel="stylesheet"]')).toHaveCount(0)
    await expect(page.locator('script[src]')).toHaveCount(0)
    expect(cssRequests).toEqual([])
    // Inline <style> carries the real stylesheet payload.
    const inlineCssBytes = await page.evaluate(() =>
      [...document.querySelectorAll('style')].reduce((n, s) => n + (s.textContent?.length ?? 0), 0))
    expect(inlineCssBytes).toBeGreaterThan(10_000)
    // And it is applied: site chrome is styled, not browser defaults.
    // chrome = the frosted bar inner (the nav row itself is burger-replaced
    // at <=760px, so it is not visible on the mobile project)
    const nav = page.locator('header.site-header .barInner')
    await expect(nav).toBeVisible()
    const navStyle = await nav.evaluate((el) => {
      const cs = getComputedStyle(el)
      return { display: cs.display, fontFamily: cs.fontFamily }
    })
    expect(['grid', 'flex']).toContain(navStyle.display)
    // v11: the menubar is position:fixed (52px frosted bar) — was sticky in
    // the pre-v11 header; the fixed bar is what the approved mockup specifies.
    const headerPosition = await page.locator('header.site-header')
      .evaluate((el) => getComputedStyle(el).position)
    expect(headerPosition).toBe('fixed')
    expect(navStyle.fontFamily.toLowerCase()).not.toContain('times')
    const bodyMargin = await page.evaluate(() => getComputedStyle(document.body).marginTop)
    expect(bodyMargin).toBe('0px')
  })
}
