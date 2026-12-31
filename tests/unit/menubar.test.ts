import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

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
  it('Menubar.astro exists and the shared Base layout imports/renders it', () => {
    const menubar = readSrc('components/Menubar.astro')
    expect(menubar.length).toBeGreaterThan(0)
    const base = readSrc('layouts/Base.astro')
    expect(base).toMatch(/import Menubar from '\.\.\/components\/Menubar\.astro'/)
    expect(base).toMatch(/<Menubar\s*\/>/)
  })

  it('exactly one site header (menubar) in src — no duplicate/legacy header markup', () => {
    // The site header/menubar exists only in Menubar.astro. Other <header>
    // tags are semantic article headers (class="article-head"), not chrome.
    const withSiteHeader = astroFiles(SRC).filter((f) => readFileSync(f, 'utf8').includes('site-header'))
    expect(withSiteHeader.map((f) => f.replace(SRC, ''))).toEqual(['components/Menubar.astro'])
    const withHeader = astroFiles(SRC).filter((f) => {
      const text = readFileSync(f, 'utf8')
      return /<header(?![^>]*article-head)/.test(text)
    })
    expect(withHeader.map((f) => f.replace(SRC, ''))).toEqual(['components/Menubar.astro'])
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
    expect(menubar).toContain('https://essexfr-platform-preview.wudessex.workers.dev')
    expect(menubar).toContain('/wall/login')
    expect(menubar).toContain('/wall/signup')
    expect(menubar).toContain('/wall/profile')
    expect(menubar).toContain('/community')
    // single source: the base URL is a constant, not repeated per link
    expect(menubar).toMatch(/const COMMUNITY = 'https:\/\/essexfr-platform-preview\.wudessex\.workers\.dev'/)
  })

  it('no dead href="#" links anywhere in the menubar', () => {
    const menubar = readSrc('components/Menubar.astro')
    expect(menubar).not.toMatch(/href=["']#["']/)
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
    // …and the rendered targets are exactly the canonical trailing-slash paths
    const menubar = readSrc('components/Menubar.astro')
    expect(menubar).toContain("{ label: 'Maps', href: '/maps/' }")
    expect(menubar).toContain("{ label: 'Wills', href: '/wills/' }")
    expect(menubar).toContain("{ label: 'Parishes', href: '/maps/' }")
    expect(menubar).toContain("{ label: 'How to read a will', href: '/wills/' }")
  })

  it('v11 structure: bar, nav triggers, four mega panels, guest default, session hook', () => {
    const menubar = readSrc('components/Menubar.astro')
    for (const cls of ['barInner', 'megaInner', 'avatarBtn', 'burger', 'signin', 'cta']) {
      expect(menubar, cls).toContain(cls)
    }
    for (const id of ['mega-collections', 'mega-mysteries', 'mega-account', 'mega-mobile']) {
      expect(menubar, id).toContain(`id="${id}"`)
    }
    // triggers carry correct ARIA wiring
    expect(menubar).toMatch(/data-menu="collections"[^>]*aria-haspopup="true"/)
    expect(menubar).toMatch(/data-menu="mysteries"[^>]*aria-controls="mega-mysteries"/)
    // HONESTY: default rendered state is guest; logged state is dormant
    // behind a documented hook — never a hardcoded/faked session.
    expect(menubar).toContain('data-menubar-session="guest"')
    expect(menubar).toContain("addEventListener('essexfr:session'")
    expect(menubar).toContain('data-menubar-session')
    expect(menubar).toContain('Your account')
    // the mockup's placeholder person must never ship
    expect(menubar).not.toContain('Benjamin Wood')
    expect(menubar).not.toContain('bjmw123')
    // no probe fetches to invented session endpoints
    expect(menubar).not.toMatch(/fetch\s*\(/)
    // Brave Shields: behaviour stays an inline script, styles ship with the page
    expect(menubar).toContain('<script is:inline>')
    expect(menubar).toContain('<style is:global>')
  })

  it('logo asset follows the repo public/ convention (webp + srcset, real alt)', () => {
    const menubar = readSrc('components/Menubar.astro')
    expect(menubar).toContain('src="/wood-logo-288.webp"')
    expect(menubar).toContain('/wood-logo-144.webp 144w')
    expect(menubar).toContain('alt="Essex Family Research logo"')
  })
})
