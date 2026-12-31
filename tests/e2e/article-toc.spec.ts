import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route('**staging.essexfr.org**', (r) => r.abort())
})

test.describe('floating article table of contents (reduced motion: no auto-preview)', () => {
  test.use({ reducedMotion: 'reduce' })

  test('replaces the old in-article TOC; hidden for fewer than 2 headings', async ({ page }) => {
    await page.goto('/learning/catholic-history/')
    // old in-article "IN THIS ARTICLE" block is gone
    await expect(page.locator('.article-head .toc')).toHaveCount(0)
    await expect(page.locator('nav.toc')).toHaveCount(0)
    const toc = page.locator('.article-toc')
    await expect(toc).toHaveCount(1)
    const btn = toc.getByRole('button', { name: 'Table of contents' })
    await expect(btn).toBeVisible()
    await expect(btn).toHaveAttribute('aria-expanded', 'false')
    await expect(btn).toHaveAttribute('aria-controls', 'article-toc-panel')
    const panel = toc.locator('#article-toc-panel')
    await expect(panel).toBeHidden()
    await expect(panel).toHaveAttribute('aria-hidden', 'true')
    await expect(panel.locator('.article-toc-title')).toHaveText('IN THIS ARTICLE')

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

  test('fixed bottom-left, round black button with white icon, no label', async ({ page }) => {
    await page.goto('/learning/catholic-history/')
    const btn = page.locator('.article-toc-btn')
    const vp = page.viewportSize()!
    const box = (await btn.boundingBox())!
    // bottom-left corner of the viewport (24px desktop / 16px phone from bottom)
    expect(box.x).toBeLessThan(60)
    expect(vp.height - (box.y + box.height)).toBeGreaterThanOrEqual(8)
    expect(vp.height - (box.y + box.height)).toBeLessThanOrEqual(30)
    expect(box.width).toBeLessThanOrEqual(44)
    expect((await btn.innerText()).trim()).toBe('')
    await expect(btn.locator('.article-toc-icon-list')).toBeVisible()
    await expect(btn.locator('.article-toc-icon-close')).toBeHidden()
    const style = await btn.evaluate((el) => {
      const cs = getComputedStyle(el)
      return {
        position: getComputedStyle(el.closest('.article-toc')!).position,
        radius: cs.borderRadius,
        bg: cs.backgroundColor,
        color: cs.color,
        z: Number(getComputedStyle(el.closest('.article-toc')!).zIndex),
      }
    })
    expect(style.position).toBe('fixed')
    expect(style.radius).toBe('50%')
    expect(style.bg).toBe('rgb(29, 29, 31)')
    expect(style.color).toBe('rgb(255, 255, 255)')
    // above page content, below menubar (100), term popover (90) and dialogs (120)
    expect(style.z).toBeGreaterThan(2)
    expect(style.z).toBeLessThan(90)
  })

  test('panel items: white/light gray, left aligned; clicking scrolls and closes', async ({
    page,
  }) => {
    await page.goto('/learning/catholic-history/')
    const toc = page.locator('.article-toc')
    const btn = toc.locator('.article-toc-btn')
    const panel = toc.locator('#article-toc-panel')
    const links = panel.locator('.article-toc-link')
    const first = links.first()
    const itemStyle = await first.evaluate((el) => {
      const cs = getComputedStyle(el)
      return { align: cs.textAlign, color: cs.color, deco: cs.textDecorationLine }
    })
    expect(itemStyle.align).toBe('left')
    expect(itemStyle.deco).toBe('none')
    expect(itemStyle.color).not.toBe('rgb(0, 0, 0)')

    // keyboard focus opens
    await btn.focus()
    await expect(panel).toBeVisible()
    await expect(btn).toHaveAttribute('aria-expanded', 'true')

    // clicking an item smooth-scrolls to the heading and closes the panel
    const link = links.nth(1)
    const href = (await link.getAttribute('href'))!
    await link.click()
    await expect(panel).toBeHidden()
    await expect(btn).toHaveAttribute('aria-expanded', 'false')
    await expect(page).toHaveURL(new RegExp(`${href}$`))
    await expect
      .poll(async () => (await page.locator(href).boundingBox())!.y)
      .toBeLessThan(140)
  })

  test('keyboard: focus opens, Escape closes and returns focus to the button', async ({
    page,
  }) => {
    await page.goto('/learning/catholic-history/')
    const btn = page.locator('.article-toc-btn')
    const panel = page.locator('#article-toc-panel')
    await btn.focus()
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

test.describe('desktop hover', () => {
  test.use({ reducedMotion: 'reduce' })
  test('hover opens; leaving closes after a delay; X icon closes immediately', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'desktop hover only')
    await page.goto('/learning/catholic-history/')
    const btn = page.locator('.article-toc-btn')
    const panel = page.locator('#article-toc-panel')
    const vp = page.viewportSize()!
    await expect(panel).toBeHidden()
    await btn.hover()
    await expect(panel).toBeVisible()
    await expect(btn).toHaveAttribute('aria-expanded', 'true')
    // open state swaps the list icon for an X
    await expect(btn.locator('.article-toc-icon-close')).toBeVisible()
    await expect(btn.locator('.article-toc-icon-list')).toBeHidden()
    // panel sits inside the viewport at the bottom-left
    const box = (await panel.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(vp.width)
    expect(box.y).toBeGreaterThanOrEqual(0)
    // moving the pointer from the button into the panel keeps it open
    await panel.locator('.article-toc-link').nth(1).hover()
    await expect(panel).toBeVisible()
    // leaving closes slowly (grace delay), not instantly
    await page.mouse.move(vp.width - 10, 10)
    await page.waitForTimeout(150)
    await expect(panel).toBeVisible()
    await expect(panel).toBeHidden() // closes after the grace delay
    // re-entering within the grace delay cancels the pending close
    await btn.hover()
    await expect(panel).toBeVisible()
    await page.mouse.move(vp.width - 10, 10)
    await page.waitForTimeout(150)
    await btn.hover()
    await page.waitForTimeout(800)
    await expect(panel).toBeVisible()
    // clicking the X closes immediately, even while the pointer is still on it
    await btn.click()
    await expect(panel).toBeHidden()
    await expect(btn.locator('.article-toc-icon-list')).toBeVisible()
    await expect(btn.locator('.article-toc-icon-close')).toBeHidden()
  })
})

test.describe('auto-preview', () => {
  test('auto-preview: load -> 3s -> open -> 3s -> close, once per load', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'timeline check covers the mechanism once')
    await page.goto('/learning/catholic-history/')
    const panel = page.locator('#article-toc-panel')
    const start = Date.now()
    await expect(panel).toBeHidden()
    await expect(panel).toBeVisible({ timeout: 6000 })
    const elapsed = Date.now() - start
    expect(elapsed).toBeGreaterThanOrEqual(2800)
    await expect(panel).toBeHidden({ timeout: 6000 })
    // only once per page load
    await page.waitForTimeout(3400)
    await expect(panel).toBeHidden()
  })

  test('hover before 3s cancels the pending auto-preview; normal hover works', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'desktop hover only')
    await page.goto('/learning/catholic-history/')
    const btn = page.locator('.article-toc-btn')
    const panel = page.locator('#article-toc-panel')
    await btn.hover()
    await expect(panel).toBeVisible()
    await page.mouse.move(page.viewportSize()!.width - 10, 10)
    await expect(panel).toBeHidden()
    await page.waitForTimeout(3300)
    // the pending auto-preview was cancelled by the interaction
    await expect(panel).toBeHidden()
  })

  test('hover during the auto-preview cancels the auto-close timer', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'desktop hover only')
    await page.goto('/learning/catholic-history/')
    const btn = page.locator('.article-toc-btn')
    const panel = page.locator('#article-toc-panel')
    await expect(panel).toBeVisible({ timeout: 6000 })
    await btn.hover()
    await page.waitForTimeout(3400)
    // still open because the user is hovering (auto-close cancelled)
    await expect(panel).toBeVisible()
    await page.mouse.move(page.viewportSize()!.width - 10, 10)
    await expect(panel).toBeHidden()
  })

  test('scrolling down significantly before 3s prevents the auto-preview', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'timeline check covers the mechanism once')
    await page.goto('/learning/catholic-history/')
    await page.evaluate(() => window.scrollTo(0, 600))
    await page.waitForTimeout(3500)
    await expect(page.locator('#article-toc-panel')).toBeHidden()
  })

})

test.describe('prefers-reduced-motion', () => {
  test.use({ reducedMotion: 'reduce' })
  test('disables auto-preview and transitions', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'timeline check covers the mechanism once')
    await page.goto('/learning/catholic-history/')
    await page.waitForTimeout(3500)
    const panel = page.locator('#article-toc-panel')
    await expect(panel).toBeHidden()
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
    const cx = box.x + box.width / 2
    const cy = box.y + box.height / 2
    await page.touchscreen.tap(cx, cy)
    await expect(panel).toBeVisible()
    await expect(btn).toHaveAttribute('aria-expanded', 'true')
    await expect(btn.locator('.article-toc-icon-close')).toBeVisible()
    // tap outside closes
    await page.touchscreen.tap(
      page.viewportSize()!.width - 5,
      Math.floor(page.viewportSize()!.height * 0.7),
    )
    await expect(panel).toBeHidden()
    // tapping the button toggles open and closed
    await page.touchscreen.tap(cx, cy)
    await expect(panel).toBeVisible()
    await page.touchscreen.tap(cx, cy)
    await expect(panel).toBeHidden()
  })
})
