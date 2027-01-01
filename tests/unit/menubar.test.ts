import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  menubarCss,
  menubarScript,
  renderMenubar,
} from '../../src/generated/design-system/adapters/astro.mjs'

const previewAuth = {
  signInUrl: 'https://essexfr-platform-preview.wudessex.workers.dev/wall/login',
  signUpUrl: 'https://essexfr-platform-preview.wudessex.workers.dev/wall/signup',
  profileUrl: 'https://essexfr-platform-preview.wudessex.workers.dev/wall/profile',
  communityUrl: 'https://essexfr-platform-preview.wudessex.workers.dev/community',
  signOutUrl: 'https://essexfr-platform-preview.wudessex.workers.dev/wall/login',
}
const menubarHtml = renderMenubar({
  pathname: '/',
  session: { state: 'guest' },
  auth: previewAuth,
})
const menubarSource = menubarHtml + '\n' + menubarCss + '\n' + menubarScript

// Menubar v11 guards (Michael 2026-12-30): exactly ONE shared menubar
// implementation rendered from the shared layout on every page, the preview
// auth/Community URLs wired to the real endpoints, no dead "#" links in the
// menubar, and the documented (dormant) session hook present so the logged
// state is never faked or hardcoded.

const SRC = fileURLToPath(new URL('../../src/', import.meta.url))
const readSrc = (rel: string) => readFileSync(join(SRC, rel), 'utf8')

const astroFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? astroFiles(join(dir, e.name)) : e.name.endsWith('.astro') ? [join(dir, e.name)] : [],
  )

describe('menubar v11: one shared component', () => {
  it('Menubar.astro exists as a thin adapter over the pinned shared artifacts and Base imports it', () => {
    const menubar = readSrc('components/Menubar.astro')
    expect(menubar.length).toBeGreaterThan(0)
    expect(menubar).toContain("from '../generated/design-system/adapters/astro.mjs'")
    expect(menubar).toContain('renderMenubar')
    expect(menubar).not.toContain('<header')
    const base = readSrc('layouts/Base.astro')
    expect(base).toMatch(/import Menubar from '\.\.\/components\/Menubar\.astro'/)
    expect(base).toMatch(/<Menubar\s*\/>/)
    expect(base).toContain('renderFooter')
    expect(base).not.toContain('foot-links')
  })

  it('exactly one site header (menubar) in src — no duplicate/legacy header markup', () => {
    // The site header/menubar exists only in Menubar.astro. Other <header>
    // tags are semantic article headers (class="article-head"), not chrome.
    const withSiteHeader = astroFiles(SRC).filter((f) => readFileSync(f, 'utf8').includes('site-header'))
    expect(withSiteHeader).toEqual([])
    expect(menubarHtml).toContain('class="site-header"')
    const withHeader = astroFiles(SRC).filter((f) => {
      const text = readFileSync(f, 'utf8')
      return /<header(?![^>]*article-head)/.test(text)
    })
    expect(withHeader).toEqual([])
    // legacy header/mobile-drawer markup and selectors are gone
    const base = readSrc('layouts/Base.astro')
    for (const legacy of ['site-nav', 'nav-links', 'nav-actions', 'nav-toggle', 'mobile-menu', 'menu-panel', 'btn-search', 'btn-account']) {
      expect(base, legacy).not.toContain(legacy)
    }
    const globalCss = readSrc('styles/global.css')
    for (const legacy of ['.nav-inner', '.nav-links{', '.menu-panel{', '.btn-account{', '.nav-toggle{']) {
      expect(globalCss, legacy).not.toContain(legacy)
    }
  })

  it('preview Community/auth URLs are wired (reused constants, real endpoints)', () => {
    const menubar = readSrc('components/Menubar.astro')
    expect(menubar).toMatch(/const COMMUNITY = 'https:\/\/essexfr-platform-preview\.wudessex\.workers\.dev'/)
    expect(menubarHtml).toContain('https://essexfr-platform-preview.wudessex.workers.dev/wall/login')
    expect(menubarHtml).toContain('https://essexfr-platform-preview.wudessex.workers.dev/wall/signup')
    expect(menubarHtml).toContain('https://essexfr-platform-preview.wudessex.workers.dev/wall/profile')
    expect(menubarHtml).toContain('https://essexfr-platform-preview.wudessex.workers.dev/community')
  })

  it('no dead href="#" links anywhere in the menubar', () => {
    expect(menubarHtml).not.toMatch(/href=["']#["']/)
  })

  it('Maps/Wills links are same-domain relative /maps/ and /wills/ everywhere in src', () => {
    // Walk every file under src/ (comments included): no absolute
    // essexfr.org/maps|wills link and no workers.dev Maps/Wills link may
    // remain — the collections repo serves those paths same-domain.
    const files = (function walk(dir: string): string[] {
      return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
      )
    })(SRC)
    for (const f of files) {
      const text = readFileSync(f, 'utf8')
      const rel = f.replace(SRC, '')
      expect(text, rel).not.toMatch(/https?:\/\/(www\.)?essexfr\.org\/(maps|wills)\b/)
      expect(text, rel).not.toMatch(/workers\.dev\/(maps|wills)\b/)
    }
    // …and the rendered Collections dropdown uses the canonical trailing-slash
    // paths: Maps/Parishes → /maps/, Wills/How to read a will → /wills/. The
    // menubar markup now comes from the pinned shared design system, so assert
    // on the rendered HTML rather than the old inline configuration.
    const mega = menubarHtml.slice(
      menubarHtml.indexOf('id="mega-collections"'),
      menubarHtml.indexOf('id="mega-mysteries"'),
    )
    expect(mega).toContain('>Maps</a>')
    expect(mega).toContain('>Wills</a>')
    expect(mega).toContain('>Parishes</a>')
    expect(mega).toContain('>How to read a will</a>')
    expect(mega.match(/href="\/maps\/"/g)).toHaveLength(2)
    expect(mega.match(/href="\/wills\/"/g)).toHaveLength(2)
  })

  it('v11 structure: bar, nav triggers, four mega panels, guest default, session hook', () => {
    for (const cls of ['barInner', 'megaInner', 'avatarBtn', 'burger', 'signin', 'cta']) {
      expect(menubarSource, cls).toContain(cls)
    }
    for (const id of ['mega-collections', 'mega-mysteries', 'mega-account', 'mega-mobile']) {
      expect(menubarHtml, id).toContain(`id="${id}"`)
    }
    // triggers carry correct ARIA wiring
    expect(menubarHtml).toMatch(/data-menu="collections"[^>]*aria-haspopup="true"/)
    expect(menubarHtml).toMatch(/data-menu="mysteries"[^>]*aria-controls="mega-mysteries"/)
    // HONESTY: default rendered state is guest; logged state is dormant
    // behind a documented hook — never a hardcoded/faked session.
    expect(menubarHtml).toContain('data-menubar-session="guest"')
    expect(menubarScript).toContain('essexfr:session')
    expect(menubarSource).toContain('data-menubar-session')
    expect(menubarHtml).toContain('Your account')
    // the mockup's placeholder person must never ship
    expect(menubarSource).not.toContain('Benjamin Wood')
    expect(menubarSource).not.toContain('bjmw123')
    // no probe fetches to invented session endpoints
    expect(menubarScript).not.toMatch(/fetch\s*\(/)
    // Brave Shields: behaviour stays an inline script, styles ship with the page;
    // Base mounts both in the document so the shared CSS adjacent-sibling rule
    // (.site-header + .page-behind) is not broken by a style tag between them.
    const base = readSrc('layouts/Base.astro')
    expect(base).toContain('<style is:global set:html={menubarCss} />')
    expect(base).toContain('<script is:inline set:html={menubarScript} />')
    const menubarAstro = readSrc('components/Menubar.astro')
    expect(menubarAstro).not.toContain('<script is:inline')
    expect(menubarAstro).not.toContain('<style is:global')
  })

  it('logo asset follows the repo public/ convention (webp + srcset, real alt)', () => {
    expect(menubarHtml).toContain('src="/wood-logo-288.webp"')
    expect(menubarHtml).toContain('/wood-logo-144.webp 144w')
    expect(menubarHtml).toContain('alt="Essex Family Research logo"')
  })
})
