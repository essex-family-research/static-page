import { test, expect, type Page } from '@playwright/test'

// Menubar v11 (approved mockup menubar-v11.html, Michael 2026-12-30):
// one shared menubar on every page — desktop guest bar + full-width mega
// dropdowns + page-behind blur, burger panel on mobile, the documented
// dormant session hook for the logged state, and the synchronized side/top/
// bottom shell standard (1280/22 container, 22px shell top below the 52px
// bar) measured across Homepage / Learning / article / Mysteries.

const COMMUNITY = 'https://essexfr-platform-preview.wudessex.workers.dev'

test.beforeEach(async ({ page }) => {
  await page.route('**staging.essexfr.org**', (r) => r.abort())
})

const desktopOnly = (projectName: string) =>
  test.skip(projectName !== 'desktop', 'explicit-viewport test; runs once on desktop')

async function blurFilter(page: Page) {
  return page.evaluate(() => getComputedStyle(document.querySelector('.page-behind')!).filter)
}

test('desktop guest: one-line Sign in + Create account, brand/Home and Community/account distances >40px at 1440', async ({ page }, testInfo) => {
  desktopOnly(testInfo.project.name)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const bar = page.locator('.site-header .barInner')
  await expect(bar).toBeVisible()
  // guest state: link + pill visible, avatar (logged) hidden
  const signin = page.locator('.site-header .barInner .signin')
  const cta = page.locator('.site-header .barInner .cta')
  await expect(signin).toBeVisible()
  await expect(signin).toHaveText('Sign in')
  await expect(cta).toBeVisible()
  await expect(cta).toHaveText('Create account')
  await expect(page.locator('.site-header .avatarBtn')).toBeHidden()
  // one line, no wrap, inside the bar, no horizontal overflow
  const fit = await page.evaluate(() => {
    const s = document.querySelector('.site-header .signin')!.getBoundingClientRect()
    const c = document.querySelector('.site-header .barInner .cta')!.getBoundingClientRect()
    const sCss = getComputedStyle(document.querySelector('.site-header .signin')!)
    const cCss = getComputedStyle(document.querySelector('.site-header .barInner .cta')!)
    return {
      sameLine: Math.abs((s.top + s.height / 2) - (c.top + c.height / 2)) < 3,
      nowrap: sCss.whiteSpace === 'nowrap' && cCss.whiteSpace === 'nowrap',
      inside: c.right <= innerWidth && s.left >= 0,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }
  })
  expect(fit.sameLine).toBe(true)
  expect(fit.nowrap).toBe(true)
  expect(fit.inside).toBe(true)
  expect(fit.overflow).toBeLessThanOrEqual(1)
  // distances: brand -> Home, Community -> account actions (both >40px)
  const distances = await page.evaluate(() => {
    const rect = (sel: string) => {
      const el = document.querySelector(sel)
      if (!el) return null
      const b = el.getBoundingClientRect()
      return { left: b.left, right: b.right }
    }
    const brand = rect('.site-header .brand')
    const home = rect('.site-header nav[aria-label="Main"] a[href="/"]')
    const community = rect('.site-header nav[aria-label="Main"] a[href^="https://essexfr-platform-preview"]')
    const account = rect('.site-header .signin')
    return {
      brandToHome: home && brand ? home.left - brand.right : -1,
      communityToAccount: account && community ? account.left - community.right : -1,
    }
  })
  expect(distances.brandToHome).toBeGreaterThan(40)
  expect(distances.communityToAccount).toBeGreaterThan(40)
})

test('desktop: Collections + Mysteries dropdowns are full-viewport-width and blur the page behind', async ({ page }, testInfo) => {
  desktopOnly(testInfo.project.name)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const collections = page.locator('[data-menu="collections"]')
  const mysteries = page.locator('[data-menu="mysteries"]')
  const panel = page.locator('#mega-collections')
  const vw = 1440
  // keep the pointer in empty space below any panel so open/close paths are
  // unambiguous (hover opens, outside click at (1400,600) is never on chrome)
  await page.mouse.move(1400, 600)
  // open with a keyboard activation (no hover involved)
  await collections.focus()
  await page.keyboard.press('Enter')
  await expect(collections).toHaveAttribute('aria-expanded', 'true')
  await expect(panel).toHaveClass(/open/)
  // full viewport width panel directly under the bar
  const box = (await panel.boundingBox())!
  expect(Math.round(box.x)).toBe(0)
  expect(Math.round(box.width)).toBe(vw)
  // translateY(-10px -> 0) transition settles under 300ms
  await expect.poll(async () => Math.round((await panel.boundingBox())!.y), { timeout: 3000 }).toBe(52)
  // panel content starts 36px below the bar (mockup .megaInner padding-top;
  // the global section rule must NOT add its own vertical padding here) and
  // dropdown content is left-aligned in its grid column
  const kicker = (await page.locator('#mega-collections .kicker').first().boundingBox())!
  expect(Math.round(kicker.y)).toBe(52 + 36)
  expect(Math.round(kicker.x)).toBe(102)
  const align = await page.locator('#mega-collections').evaluate((el) => getComputedStyle(el).textAlign)
  expect(align).toBe('left')
  // page behind blurred (transition settles ~350ms), menubar stays sharp
  await expect.poll(() => blurFilter(page), { timeout: 3000 }).toContain('blur(16px)')
  const barFilter = await page.locator('.site-header .bar').evaluate((el) => getComputedStyle(el).filter)
  expect(barFilter).toBe('none')
  await expect.poll(async () => page.evaluate(() => document.body.classList.contains('menu-open'))).toBe(true)
  // the other panel is closed and not keyboard-focusable (visibility hidden)
  await expect(page.locator('#mega-mysteries')).toHaveCSS('visibility', 'hidden')
  // hover opens / moving between triggers switches panels
  await mysteries.hover()
  await expect(page.locator('#mega-mysteries')).toHaveClass(/open/)
  await expect(panel).not.toHaveClass(/open/)
  await expect(mysteries).toHaveAttribute('aria-expanded', 'true')
  const mBox = (await page.locator('#mega-mysteries').boundingBox())!
  expect(Math.round(mBox.width)).toBe(vw)
  // Mysteries panel links are real routes (no dead # links)
  for (const href of ['/mysteries/#core-parishes', '/mysteries/#ring-project', '/mysteries/', '/mysteries/#reports', '/mysteries/#downloads', '/learning/#research-strategies'])
    await expect(page.locator(`#mega-mysteries a[href="${href}"]`)).toBeAttached()
  // Escape closes and returns focus to the trigger that opened the panel
  await page.keyboard.press('Escape')
  await expect(page.locator('#mega-mysteries')).not.toHaveClass(/open/)
  await expect(mysteries).toBeFocused()
  await expect(page.locator('#mega-mysteries')).toHaveCSS('visibility', 'hidden')
  await expect(page.locator('#mega-mysteries')).toHaveAttribute('inert', '')
  await expect.poll(() => blurFilter(page), { timeout: 3000 }).not.toContain('blur')
  // click toggles: pointer already resting on the trigger — hover opened it,
  // the click closes it (and a further click reopens: plain toggle)
  await collections.hover()
  await expect(panel).toHaveClass(/open/)
  await collections.click()
  await expect(panel).not.toHaveClass(/open/)
  await collections.click()
  await expect(panel).toHaveClass(/open/)
  // outside click closes: leave the header first (mouse may have closed it
  // via mouseleave), reopen by keyboard with the pointer still outside, then
  // a click at the same outside point — no boundary crossing — must close it
  await page.mouse.move(1400, 600)
  await collections.focus()
  await page.keyboard.press('Enter')
  await expect(panel).toHaveClass(/open/)
  await page.mouse.click(1400, 600)
  await expect(panel).not.toHaveClass(/open/)
  await expect(collections).toHaveAttribute('aria-expanded', 'false')
  await expect.poll(() => blurFilter(page), { timeout: 3000 }).not.toContain('blur')
})

test('desktop: logged-in state via the documented session hook (test-only activation)', async ({ page }, testInfo) => {
  desktopOnly(testInfo.project.name)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  // HONESTY: default rendered state is guest — no detection, no probe.
  await expect(page.locator('[data-menubar]')).toHaveAttribute('data-menubar-session', 'guest')
  await expect(page.locator('[data-account-name]')).toHaveText('Your account')
  await expect(page.locator('.site-header .avatarBtn')).toBeHidden()
  // test-only activation through the documented CustomEvent hook
  await page.evaluate((community) => {
    document.dispatchEvent(new CustomEvent('essexfr:session', {
      detail: { name: 'Test Researcher', handle: 'tester', community },
    }))
  }, COMMUNITY)
  await expect(page.locator('body')).toHaveClass(/logged/)
  const avatarBtn = page.locator('.site-header .avatarBtn')
  await expect(avatarBtn).toBeVisible()
  // black 34px circle with white person icon + black down-triangle
  const avatar = await page.locator('.site-header .avatar').evaluate((el) => {
    const cs = getComputedStyle(el)
    const r = el.getBoundingClientRect()
    return { w: r.width, h: r.height, bg: cs.backgroundColor, radius: cs.borderRadius }
  })
  expect(Math.round(avatar.w)).toBe(34)
  expect(Math.round(avatar.h)).toBe(34)
  expect(avatar.bg).toBe('rgb(0, 0, 0)')
  expect(parseFloat(avatar.radius)).toBeGreaterThanOrEqual(17)
  await expect(page.locator('.site-header .avatar svg')).toBeVisible()
  const tri = await page.locator('.site-header .tri').boundingBox()
  expect(tri!.width).toBeGreaterThan(0)
  expect(tri!.height).toBeGreaterThan(0)
  // guest controls hidden while logged
  await expect(page.locator('.site-header .barInner .signin')).toBeHidden()
  await expect(page.locator('.site-header .barInner .cta')).toBeHidden()
  await expect(page.locator('.site-header .mm-auth .signin')).toBeHidden()
  // account dropdown opens full-width with the supplied real name (hover
  // opens it — the documented trigger behaviour on hover-capable devices)
  await avatarBtn.hover()
  const account = page.locator('#mega-account')
  await expect(account).toHaveClass(/open/)
  const box = (await account.boundingBox())!
  expect(Math.round(box.x)).toBe(0)
  expect(Math.round(box.width)).toBe(1440)
  await expect(page.locator('[data-account-name]')).toHaveText('Test Researcher')
  await expect(page.locator('[data-account-handle]')).toHaveText('@tester')
  await expect(account.locator('a[href="' + COMMUNITY + '/wall/profile"]')).toBeAttached()
  await expect(account.locator('a[href="' + COMMUNITY + '/wall/login"]')).toBeAttached()
  await expect(account.locator('a[href="' + COMMUNITY + '/community"]')).toBeAttached()
  // back to guest via the same hook
  await page.keyboard.press('Escape')
  await expect(account).not.toHaveClass(/open/)
  await page.evaluate(() => {
    document.dispatchEvent(new CustomEvent('essexfr:session', { detail: null }))
  })
  await expect(page.locator('body')).not.toHaveClass(/logged/)
  await expect(page.locator('.site-header .barInner .signin')).toBeVisible()
})

test('mobile 390: burger opens the frosted panel with page blur', async ({ page }, testInfo) => {
  desktopOnly(testInfo.project.name)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const burger = page.locator('.site-header .burger')
  const panel = page.locator('#mega-mobile')
  await expect(burger).toBeVisible()
  await expect(page.locator('.site-header nav[aria-label="Main"]')).toBeHidden()
  await burger.click()
  await expect(panel).toHaveClass(/open/)
  await expect(burger).toHaveAttribute('aria-expanded', 'true')
  await expect.poll(() => blurFilter(page), { timeout: 3000 }).toContain('blur(16px)')
  const box = (await panel.boundingBox())!
  expect(Math.round(box.width)).toBe(390)
  expect(Math.round(box.x)).toBe(0)
  // tablet/mobile: bar auth actions are hidden; only burger stays in the bar
  await expect(page.locator('.site-header .account .signin')).toBeHidden()
  await expect(page.locator('.site-header .account .cta')).toBeHidden()
  // full menu incl. auth links, one column
  await expect(panel.locator('a')).toHaveCount(10)
  await expect(panel.locator('.mm-auth .signin')).toBeVisible()
  await expect(panel.locator('.mm-auth .signin')).toHaveText('Sign in')
  await expect(panel.locator('.mm-auth .cta')).toBeVisible()
  await expect(panel.locator('.mm-auth .cta')).toHaveText('Create account')
  const cols = await panel.locator('.megaInner').evaluate((el) => getComputedStyle(el).gridTemplateColumns)
  expect(cols.split(' ').length).toBe(1)
  // no horizontal overflow with the panel open
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
  await page.keyboard.press('Escape')
  await expect(panel).not.toHaveClass(/open/)
  await expect(burger).toBeFocused()
})

test('tablet/mobile: auth actions live only in the burger panel (320/360/390)', async ({ page }, testInfo) => {
  desktopOnly(testInfo.project.name)
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 740 })
    await page.goto('/')
    // bar shows the burger only — no Sign in / Create account beside it
    const burger = page.locator('.site-header .burger')
    await expect(burger, `width ${width}`).toBeVisible()
    await expect(page.locator('.site-header .account .signin'), `width ${width}`).toBeHidden()
    await expect(page.locator('.site-header .account .cta'), `width ${width}`).toBeHidden()
    await burger.click()
    const panel = page.locator('#mega-mobile')
    await expect(panel).toHaveClass(/open/)
    await expect(panel.locator('.mm-auth .signin')).toBeVisible()
    await expect(panel.locator('.mm-auth .cta')).toBeVisible()
    const fit = await page.evaluate(() => {
      const s = document.querySelector('#mega-mobile .mm-auth .signin')!.getBoundingClientRect()
      const c = document.querySelector('#mega-mobile .mm-auth .cta')!.getBoundingClientRect()
      return {
        sameLine: Math.abs((s.top + s.height / 2) - (c.top + c.height / 2)) < 3,
        inside: c.right <= innerWidth + 0.5 && s.left >= 0,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }
    })
    expect(fit, `width ${width}`).toEqual({ sameLine: true, inside: true, overflow: 0 })
  }
})

test('container side margins + breadcrumb position are identical across page types', async ({ page }, testInfo) => {
  desktopOnly(testInfo.project.name)
  const pages = [
    { key: 'home', path: '/', container: 'main .section .wrap' },
    { key: 'learning', path: '/learning/', container: 'main .wrap' },
    { key: 'article', path: '/learning/catholic-history/', container: '.article' },
    { key: 'mysteries', path: '/mysteries/', container: '.mysteries-page .wrap' },
  ]
  const viewports = [
    { width: 1440, height: 900, contentEdge: 102, top: 74 },
    { width: 768, height: 1024, contentEdge: 22, top: 74 },
    { width: 390, height: 844, contentEdge: 16, top: 68 },
  ]
  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height })
    const measured = []
    for (const p of pages) {
      await page.goto(p.path)
      const m = await page.evaluate((sel) => {
        const container = document.querySelector(sel)!
        const cs = getComputedStyle(container)
        const r = container.getBoundingClientRect()
        const left = r.left + parseFloat(cs.paddingLeft)
        const right = innerWidth - (r.right - parseFloat(cs.paddingRight))
        const bc = document.querySelector('nav[aria-label="Breadcrumb"]')!
        const bcs = getComputedStyle(bc)
        const br = bc.getBoundingClientRect()
        return {
          contentLeft: Math.round(left * 10) / 10,
          contentRight: Math.round(right * 10) / 10,
          bcLeft: Math.round((br.left + parseFloat(bcs.paddingLeft)) * 10) / 10,
          bcTop: Math.round(br.top * 10) / 10,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        }
      }, p.container)
      measured.push({ key: p.key, ...m })
    }
    // side margins equal within 1px across the four page types …
    for (const m of measured) {
      expect(Math.abs(m.contentLeft - m.contentRight), `${vp.width} ${m.key} symmetric`).toBeLessThanOrEqual(1)
      expect(Math.abs(m.contentLeft - measured[0].contentLeft), `${vp.width} ${m.key}`).toBeLessThanOrEqual(1)
      // … breadcrumb top/left equal within 1px where present …
      expect(Math.abs(m.bcLeft - measured[0].bcLeft), `${vp.width} ${m.key} bcLeft`).toBeLessThanOrEqual(1)
      expect(Math.abs(m.bcTop - measured[0].bcTop), `${vp.width} ${m.key} bcTop`).toBeLessThanOrEqual(1)
      // … and both hit the one shared standard exactly.
      expect(Math.abs(m.contentLeft - vp.contentEdge), `${vp.width} ${m.key} standard`).toBeLessThanOrEqual(1)
      expect(Math.abs(m.bcTop - vp.top), `${vp.width} ${m.key} top`).toBeLessThanOrEqual(1)
      expect(m.overflow, `${vp.width} ${m.key} overflow`).toBeLessThanOrEqual(1)
    }
  }
})

test('every page renders exactly one menubar with the current-page state', async ({ page }) => {
  for (const path of ['/', '/learning/', '/learning/catholic-history/', '/mysteries/']) {
    await page.goto(path)
    await expect(page.locator('header.site-header')).toHaveCount(1)
    await expect(page.locator('header.site-header nav[aria-label="Main"]')).toHaveCount(1)
    const current = await page.locator('header.site-header nav .current').allTextContents()
    if (path === '/') expect(current).toEqual(['Home'])
    else if (path.startsWith('/learning')) expect(current).toEqual(['Learning'])
    else expect(current).toEqual(['Mysteries'])
    // Collections/Community are never current on this static site (the
    // Mysteries button does carry the current state on /mysteries*)
    await expect(page.locator('header.site-header nav button[data-menu="collections"].current')).toHaveCount(0)
    await expect(page.locator('header.site-header nav a[href^="https://essexfr-platform-preview"].current')).toHaveCount(0)
  }
})
