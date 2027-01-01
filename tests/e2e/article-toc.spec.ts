import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route('**staging.essexfr.org**', (r) => r.abort())
})

test.describe('floating article table of contents (reduced motion: no auto intro)', () => {
  test.use({ reducedMotion: 'reduce' })

  test('replaces the old in-article TOC; hidden for fewer than 2 headings', async ({ page }) => {
    await page.goto('/learning/catholic-history/')
    // old in-article "IN THIS ARTICLE" block is gone
    await expect(page.locator('.article-head .toc')).toHaveCount(0)
    await expect(page.locator('nav.toc')).toHaveCount(0)
    const toc = page.locator('.article-toc')
    await expect(toc).toHaveCount(1)
    const btn = toc.getByRole('button', { name: 'Table of Contents' })
    await expect(btn).toBeVisible()
    await expect(btn).toHaveAttribute('aria-expanded', 'false')
    await expect(btn).toHaveAttribute('aria-controls', 'article-toc-panel')
    const panel = toc.locator('#article-toc-panel')
    await expect(panel).toBeHidden()
    await expect(panel).toHaveAttribute('aria-hidden', 'true')
    await expect(panel.locator('.article-toc-title')).toHaveText('TABLE OF CONTENTS')

    // one heading only -> no button and no old block
    await page.goto('/learning/honorable-mention/')
    await expect(page.locator('.article-toc')).toHaveCount(0)
    await expect(page.locator('.article-head .toc')).toHaveCount(0)
  })

  test('generates items from article headings (h2 + h3 subheads)', async ({ page }) => {
    await page.goto('/learning/catholic-history/')
    const headingTexts = await page.locator('.article-body h2').allTextContents()
    const linkTexts = await page.locator('.article-toc-link').allTextContents()
    expect(linkTexts).toEqual(headingTexts)
    const hrefs = await page.locator('.article-toc-link').evaluateAll((els) =>
      els.map((el) => el.getAttribute('href')),
    )
    for (const href of hrefs) {
      expect(href).toMatch(/^#/)
      await expect(page.locator(href!)).toHaveCount(1)
    }

    // h3 subheads become nested items when the article uses them
    await page.goto('/learning/explore-nonconformity-in-essex/')
    const expected = await page
      .locator('.article-body h2, .article-body h3')
      .evaluateAll((els) => els.map((el) => el.textContent?.trim()))
    const rendered = await page.locator('.article-toc-link').allTextContents()
    expect(rendered).toEqual(expected)
    await expect(page.locator('.article-toc-item-sub .article-toc-link')).toHaveCount(3)
  })

  test('rest state: 44x44 black circle bottom-left, icon only, panel closed (mockup v4)', async ({
    page,
  }) => {
    // reduced motion skips the auto intro, so the circle is stable forever
    await page.goto('/learning/catholic-history/')
    const toc = page.locator('.article-toc')
    const btn = page.locator('.article-toc-btn')
    const vp = page.viewportSize()!
    await page.waitForTimeout(500)
    const box = (await btn.boundingBox())!
    const style = await btn.evaluate((el) => {
      const root = getComputedStyle(el.closest('.article-toc')!)
      const cs = getComputedStyle(el)
      return {
        position: root.position,
        left: parseFloat(root.left),
        bottom: parseFloat(root.bottom),
        z: Number(root.zIndex),
        w: cs.width,
        h: cs.height,
        radius: cs.borderRadius,
        bg: cs.backgroundColor,
        color: cs.color,
        border: cs.borderTopWidth,
        font: cs.fontSize,
        pad: cs.padding,
        gap: cs.gap,
        overflow: cs.overflow,
        wrap: cs.whiteSpace,
        cursor: cs.cursor,
        display: cs.display,
        align: cs.alignItems,
        shadow: cs.boxShadow,
        transition: cs.transition,
        icon: (() => {
          const svg = el.querySelector('svg')!
          return { w: svg.getBoundingClientRect().width, h: svg.getBoundingClientRect().height }
        })(),
        labelOpacity: getComputedStyle(el.querySelector('.article-toc-label')!).opacity,
      }
    })
    // fixed corner exactly as the mockup
    expect(style.position).toBe('fixed')
    expect(style.left).toBe(18)
    expect(style.bottom).toBe(18)
    expect(style.z).toBe(30)
    expect(box.x).toBeGreaterThanOrEqual(16)
    expect(box.x).toBeLessThanOrEqual(20)
    expect(vp.height - (box.y + box.height)).toBeGreaterThanOrEqual(16)
    expect(vp.height - (box.y + box.height)).toBeLessThanOrEqual(20)
    // 44x44 circle, #111, radius 999px, border 0, 13px, 0 12px padding,
    // 7px gap, overflow hidden, nowrap, pointer, flex, aligned center
    expect(Math.round(box.width)).toBe(44)
    expect(Math.round(box.height)).toBe(44)
    expect(style.w).toBe('44px')
    expect(style.h).toBe('44px')
    expect(style.radius).toBe('999px')
    expect(style.bg).toBe('rgb(17, 17, 17)')
    expect(style.color).toBe('rgb(255, 255, 255)')
    expect(style.border).toBe('0px')
    expect(style.font).toBe('13px')
    expect(style.pad).toBe('0px 12px')
    expect(style.gap).toBe('7px')
    expect(style.overflow).toBe('hidden')
    expect(style.wrap).toBe('nowrap')
    expect(style.cursor).toBe('pointer')
    expect(style.display).toBe('flex')
    expect(style.align).toBe('center')
    expect(style.shadow).toContain('28px')
    // reduced motion disables transitions (site convention); the .45s width
    // transition itself is asserted in the auto-intro test below
    expect(style.transition).toBe('none')
    // Lucide list-tree icon at 18x18, label hidden at rest
    expect(style.icon.w).toBe(18)
    expect(style.icon.h).toBe(18)
    expect(style.labelOpacity).toBe('0')
    // panel closed
    await expect(btn).toHaveAttribute('aria-expanded', 'false')
    const panel = page.locator('#article-toc-panel')
    await expect(panel).toBeHidden()
    // hovering never opens it
    await btn.hover()
    await page.waitForTimeout(400)
    await expect(panel).toBeHidden()
  })

  test('click expands to the 160px pill + opens; link click jumps and closes', async ({
    page,
  }) => {
    await page.goto('/learning/catholic-history/')
    const toc = page.locator('.article-toc')
    const btn = toc.locator('.article-toc-btn')
    const panel = toc.locator('#article-toc-panel')
    const links = panel.locator('.article-toc-link')

    // panel items keep the existing list: left aligned, white, no underline
    const first = links.first()
    const itemStyle = await first.evaluate((el) => {
      const cs = getComputedStyle(el)
      return {
        align: cs.textAlign,
        color: cs.color,
        deco: cs.textDecorationLine,
        display: cs.display,
        justify: cs.justifyContent,
        font: cs.fontSize,
        pad: cs.padding,
        radius: cs.borderRadius,
      }
    })
    expect(itemStyle.align).toBe('left')
    expect(itemStyle.deco).toBe('none')
    expect(itemStyle.color).toBe('rgb(255, 255, 255)')
    expect(itemStyle.display).toBe('flex')
    expect(itemStyle.justify).toBe('space-between')
    expect(itemStyle.font).toBe('15px')
    expect(itemStyle.pad).toBe('11px 12px')
    expect(itemStyle.radius).toBe('10px')

    // keyboard focus does NOT open the panel (only click / the auto intro)
    await btn.focus()
    await expect(panel).toBeHidden()
    await expect(btn).toHaveAttribute('aria-expanded', 'false')

    // an explicit click expands to exactly 160px and opens the panel
    await btn.click()
    await expect(panel).toBeVisible()
    await expect(btn).toHaveAttribute('aria-expanded', 'true')
    await expect(btn).toHaveCSS('width', '160px')
    await expect(toc.locator('.article-toc-label')).toHaveCSS('opacity', '1')

    // panel geometry: fixed above the circle at the mockup coordinates
    const p = await panel.evaluate((el) => {
      const cs = getComputedStyle(el)
      return {
        position: cs.position,
        left: parseFloat(cs.left),
        bottom: parseFloat(cs.bottom),
        width: cs.width,
        maxW: cs.maxWidth,
        bg: cs.backgroundColor,
        radius: cs.borderRadius,
        pad: cs.padding,
        shadow: cs.boxShadow,
        z: Number(cs.zIndex),
        opacity: cs.opacity,
        transform: cs.transform,
      }
    })
    expect(p.position).toBe('fixed')
    expect(p.left).toBe(18)
    expect(p.bottom).toBe(74)
    expect(p.width).toBe('290px')
    // max-width: calc(100vw - 36px) — either the specified calc (spec text)
    // or Chromium's resolved px value
    expect(p.maxW === 'calc(100vw - 36px)' || /^\d+(\.\d+)?px$/.test(p.maxW)).toBe(true)
    expect(p.bg).toBe('rgb(17, 17, 17)')
    expect(p.radius).toBe('16px')
    expect(p.pad).toBe('10px')
    expect(p.shadow).toContain('50px')
    expect(p.z).toBe(30)
    expect(p.opacity).toBe('1')
    // open state translateY(0) — Chromium reports the identity matrix
    expect(['none', 'matrix(1, 0, 0, 1, 0, 0)']).toContain(p.transform)
    // panel header: 12px, letterspaced, translucent white
    const title = panel.locator('.article-toc-title')
    await expect(title).toHaveText('TABLE OF CONTENTS')
    await expect(title).toHaveCSS('font-size', '12px')
    await expect(title).toHaveCSS('letter-spacing', '1.2px')
    await expect(title).toHaveCSS('color', 'rgba(255, 255, 255, 0.55)')

    // clicking an item jumps to the heading and closes (button back to 44px)
    const link = links.nth(1)
    const href = (await link.getAttribute('href'))!
    await link.click()
    await expect(panel).toBeHidden()
    await expect(btn).toHaveAttribute('aria-expanded', 'false')
    await expect(btn).toHaveCSS('width', '44px')
    await expect(page).toHaveURL(new RegExp(`${href}$`))
    // heading lands clear of the fixed 52px menubar (scroll offset)
    await expect
      .poll(async () => (await page.locator(href).boundingBox())!.y)
      .toBeLessThan(140)
  })

  test('clicking outside closes the open panel (button back to circle)', async ({ page }) => {
    await page.goto('/learning/catholic-history/')
    const btn = page.locator('.article-toc-btn')
    const panel = page.locator('#article-toc-panel')
    await btn.click()
    await expect(panel).toBeVisible()
    const vp = page.viewportSize()!
    await page.mouse.click(vp.width - 10, Math.floor(vp.height / 2))
    await expect(panel).toBeHidden()
    await expect(btn).toHaveCSS('width', '44px')
    await expect(btn).toHaveAttribute('aria-expanded', 'false')
  })

  test('keyboard: Escape closes the open panel and returns focus to the button', async ({
    page,
  }) => {
    await page.goto('/learning/catholic-history/')
    const btn = page.locator('.article-toc-btn')
    const panel = page.locator('#article-toc-panel')
    await btn.click()
    await expect(panel).toBeVisible()
    await panel.locator('.article-toc-link').first().focus()
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(btn).toBeFocused()
    await expect(btn).toHaveAttribute('aria-expanded', 'false')
  })

  test('scroll spy highlights the section currently in view', async ({ page }) => {
    await page.goto('/learning/catholic-history/')
    const links = page.locator('.article-toc-link')
    const hrefs = await links.evaluateAll((els) => els.map((el) => el.getAttribute('href')!))
    expect(hrefs.length).toBeGreaterThan(2)
    // scroll so the second heading sits near the top of the viewport
    await page.evaluate((id) => {
      const el = document.getElementById(id)!
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 80)
    }, hrefs[1].slice(1))
    await expect
      .poll(async () => page.locator('.article-toc-link.is-active').getAttribute('href'))
      .toBe(hrefs[1])
    await expect(page.locator(`.article-toc-link[href="${hrefs[1]}"]`)).toHaveAttribute(
      'aria-current',
      'location',
    )
    // a different section takes over after scrolling further
    await page.evaluate((id) => {
      const el = document.getElementById(id)!
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 80)
    }, hrefs[2].slice(1))
    await expect
      .poll(async () => page.locator('.article-toc-link.is-active').getAttribute('href'))
      .toBe(hrefs[2])
  })
})

test.describe('one-time auto intro (mockup v4 timing)', () => {
  test('circle at load, expands + opens ~2s after load, closes + shrinks ~3s later', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'timeline check covers the mechanism once')
    await page.goto('/learning/catholic-history/')
    const btn = page.locator('.article-toc-btn')
    const panel = page.locator('#article-toc-panel')
    // at rest immediately after load: 44px circle, panel closed, with the
    // mockup's .45s width transition armed (motion allowed here)
    await expect(btn).toHaveCSS('width', '44px')
    await expect(panel).toBeHidden()
    expect(
      await btn.evaluate((el) => getComputedStyle(el).transition),
    ).toContain('0.45s')
    // 2000ms after load: the pill auto-expands to 160px AND the panel opens
    await expect(panel).toBeVisible({ timeout: 3500 })
    await expect(btn).toHaveCSS('width', '160px')
    await expect(btn).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('.article-toc-label')).toHaveCSS('opacity', '1')
    // 3000ms later: panel closes and the button shrinks back to the circle
    await expect(panel).toBeHidden({ timeout: 5000 })
    await expect(btn).toHaveCSS('width', '44px')
    await expect(btn).toHaveAttribute('aria-expanded', 'false')
    // and it stays closed — the intro runs only once per page load
    await page.waitForTimeout(2500)
    await expect(panel).toBeHidden()
    await expect(btn).toHaveCSS('width', '44px')
  })

  test('a click before/during the intro cancels the pending auto timers', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'timeline check covers the mechanism once')
    await page.goto('/learning/catholic-history/')
    const btn = page.locator('.article-toc-btn')
    const panel = page.locator('#article-toc-panel')
    // explicit click opens immediately and takes over from the auto intro:
    // no auto-close fires 3s later (that timer never got scheduled)
    await btn.click()
    await expect(panel).toBeVisible()
    await expect(btn).toHaveCSS('width', '160px')
    await page.waitForTimeout(4500)
    await expect(panel).toBeVisible()
    await expect(btn).toHaveCSS('width', '160px')
    // and a second click closes it right away
    await btn.click()
    await expect(panel).toBeHidden()
    await expect(btn).toHaveCSS('width', '44px')
  })
})

test.describe('prefers-reduced-motion', () => {
  test.use({ reducedMotion: 'reduce' })
  test('skips the auto intro and disables transitions', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'timeline check covers the mechanism once')
    await page.goto('/learning/catholic-history/')
    const panel = page.locator('#article-toc-panel')
    const btn = page.locator('.article-toc-btn')
    await page.waitForTimeout(3500)
    // no 2s auto intro under reduced motion: still the circle, still closed
    await expect(panel).toBeHidden()
    await expect(btn).toHaveCSS('width', '44px')
    const duration = await panel.evaluate((el) => getComputedStyle(el).transitionDuration)
    expect(duration.split(',').every((v) => parseFloat(v) === 0)).toBe(true)
  })
})

test.describe('touch', () => {
  test.use({ reducedMotion: 'reduce', hasTouch: true })
  test('tap toggles the panel; tapping outside closes it', async ({ page, hasTouch }, testInfo) => {
    test.skip(!hasTouch || testInfo.project.name !== 'mobile', 'mobile touch only')
    await page.goto('/learning/catholic-history/')
    const btn = page.locator('.article-toc-btn')
    const panel = page.locator('#article-toc-panel')
    await expect(panel).toBeHidden()
    const box = (await btn.boundingBox())!
    // the resting state on mobile is the same 44px circle
    expect(Math.round(box.width)).toBe(44)
    expect(Math.round(box.height)).toBe(44)
    const cx = box.x + box.width / 2
    const cy = box.y + box.height / 2
    await page.touchscreen.tap(cx, cy)
    await expect(panel).toBeVisible()
    await expect(btn).toHaveAttribute('aria-expanded', 'true')
    await expect(btn).toHaveCSS('width', '160px')
    // panel stays inside the viewport (290px wide at left 18px)
    const pbox = (await panel.boundingBox())!
    expect(pbox.x).toBeGreaterThanOrEqual(0)
    expect(pbox.x + pbox.width).toBeLessThanOrEqual(page.viewportSize()!.width)
    // tap outside closes
    await page.touchscreen.tap(
      page.viewportSize()!.width - 5,
      Math.floor(page.viewportSize()!.height * 0.7),
    )
    await expect(panel).toBeHidden()
    await expect(btn).toHaveCSS('width', '44px')
    // tapping the button toggles open and closed
    await page.touchscreen.tap(cx, cy)
    await expect(panel).toBeVisible()
    await page.touchscreen.tap(cx, cy)
    await expect(panel).toBeHidden()
  })
})
