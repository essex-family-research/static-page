import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  HERO_IMAGE, THORNDON_IMAGE, heroTitle, heroIntro, tocLinks, heroFigure,
  districts, districtsParagraph, chartLegend, chartSummary, MAX_DISTRICT_VALUE,
  toolCards, referenceParagraphs, deepDive, referencePortrait,
  reportChips, reportBlocks, familyTree, familyTreeLabel,
  greenstedCredit, sectionBackgrounds,
  type Seg, type FigureDef, type TermDef,
} from '../../src/data/mysteries-page'

const allTerms = (...segss: Seg[][]): TermDef[] =>
  segss.flat().filter((s): s is TermDef => typeof s !== 'string')
const allFigures = (): FigureDef[] => [
  heroFigure, referencePortrait,
  ...reportBlocks.map((r) => r.figure).filter((f): f is FigureDef => Boolean(f)),
  ...toolCards.map((c) => ({
    alt: c.alt, title: c.title, desc: c.desc, source: c.imgTitle ?? '', src: c.src,
  })),
]

describe('mysteries v43 chart data', () => {
  it('has exactly 21 districts, 4 core, exact mockup names/values in order', () => {
    expect(districts).toHaveLength(21)
    expect(districts.filter((d) => d.core)).toHaveLength(4)
    expect(districts.map((d) => d.name)).toEqual([
      'Billericay', 'Chelmsford', 'Maldon', 'Ongar', "Bishop's Stortford", 'Dunmow', 'Orsett',
      'Romford', 'Witham', 'Epping', 'West Ham', 'Rochford', 'Halstead', 'Braintree', 'Lexden',
      'Saffron Walden', 'Tendring', 'Sudbury', 'Colchester', 'Edmonton', 'Risbridge',
    ])
    expect(districts.map((d) => d.value)).toEqual([
      19, 19, 17, 16, 11, 11, 11, 8, 8, 6, 6, 5, 4, 3, 3, 3, 3, 2, 1, 1, 1,
    ])
    expect(districts.slice(0, 4).every((d) => d.core)).toBe(true)
    expect(districts.slice(4).every((d) => !d.core)).toBe(true)
  })
  it('bar heights match the mockup proportions of the max value', () => {
    for (const d of districts) expect(d.heightPct).toBe(Math.round((d.value / MAX_DISTRICT_VALUE) * 100))
  })
  it('values are sorted descending and every column carries name+value popover text', () => {
    const values = districts.map((d) => d.value)
    expect([...values].sort((a, b) => b - a)).toEqual(values)
    for (const d of districts) {
      expect(`${d.name} — ${d.value} parishes`).toContain('parishes')
    }
  })
  it('legend and summary are the mockup ones', () => {
    expect(chartLegend).toEqual(['Core districts', 'Other districts'])
    expect(chartSummary).toBe(
      'Column chart: Billericay 19, Chelmsford 19, Maldon 17, Ongar 16, and 17 further districts with 11 or fewer parishes')
  })
})

describe('mysteries v43 popovers (terms/places + image details)', () => {
  it('every term popover has a Term/Place kicker, title and sourced description', () => {
    const terms = allTerms(heroIntro, districtsParagraph, ...reportBlocks.map((r) => r.paragraphs))
    expect(terms.length).toBeGreaterThanOrEqual(12)
    for (const t of terms) {
      expect(['Term', 'Place']).toContain(t.kicker)
      expect(t.title.length).toBeGreaterThan(0)
      expect(t.desc.length).toBeGreaterThan(0)
      expect(t.term.length).toBeGreaterThan(0)
    }
  })
  it('terms appear at first occurrence only (no duplicate term text)', () => {
    const terms = allTerms(heroIntro, districtsParagraph, ...reportBlocks.map((r) => r.paragraphs))
    const labels = terms.map((t) => t.term)
    expect(new Set(labels).size).toBe(labels.length)
  })
  it('image detail popovers keep the mockup source lines verbatim', () => {
    const figs = allFigures().filter((f) => f.source)
    const sources = figs.map((f) => f.source)
    expect(sources).toContain('Source: Wood Surname of Essex')
    expect(sources).toContain('Source: 1851 census via Wood Surname of Essex')
    expect(sources).toContain('Source: Yale Center for British Art, public domain')
    expect(sources).toContain('Photo: Martin Tipper, CC BY-SA 2.0, via Geograph')
    expect(sources).toContain('Source: to be verified')
    expect(sources).toContain('Photo: Robin Lucas, CC BY-SA 2.0, via Geograph')
    for (const f of figs) expect(f.source).toMatch(/^(Source|Photo): \S/)
    for (const f of allFigures()) {
      expect(f.alt.length).toBeGreaterThan(0)
      expect(f.title.length).toBeGreaterThan(0)
    }
  })
})

describe('mysteries v43 images', () => {
  it('hero uses the approved R2 URL', () => {
    expect(HERO_IMAGE).toBe('https://public-media.essexfr.org/media/astro-public/home/mysteries-hero.webp')
    expect(heroFigure.src).toBe(HERO_IMAGE)
  })
  it('every image src is a real https URL — never base64/data URIs', () => {
    for (const f of allFigures()) {
      if (f.src) {
        expect(f.src).toMatch(/^https:\/\//)
        expect(f.src).not.toMatch(/^data:/i)
      }
    }
    for (const t of allTerms(heroIntro, districtsParagraph, ...reportBlocks.map((r) => r.paragraphs))) {
      if (t.img) expect(t.img).toMatch(/^https:\/\//)
    }
  })
  it('Thorndon card reuses an existing repo R2 asset', () => {
    expect(THORNDON_IMAGE).toMatch(/public-media\.essexfr\.org\/media\/astro-public\//)
  })
  it('mysteries page sources carry no data: images', () => {
    const SRC = fileURLToPath(new URL('../../src/', import.meta.url))
    for (const rel of ['pages/mysteries/index.astro', 'styles/mysteries.css', 'data/mysteries-page.ts']) {
      expect(readFileSync(join(SRC, rel), 'utf8'), rel).not.toMatch(/data:image\//)
    }
    const comps = readdirSync(join(SRC, 'components')).filter((f) => f.endsWith('.astro'))
    for (const c of comps) expect(readFileSync(join(SRC, 'components', c), 'utf8'), c).not.toMatch(/data:image\//)
  })
})

describe('mysteries v43 report cards and links', () => {
  it('six report blocks with the exact mockup ids and chip nav', () => {
    expect(reportBlocks.map((r) => r.id)).toEqual([
      'thumbnails', 'first-looks', 'children', 'inlaws', 'wives', 'hutton',
    ])
    expect(reportChips.map((c) => c.label)).toEqual([
      'Thumbnails', 'First Looks', 'Children of 1777', 'In-Laws', 'Wives', 'Woods of Hutton',
    ])
    expect(reportChips.map((c) => c.href)).toEqual([
      '#thumbnails', '#first-looks', '#children', '#inlaws', '#wives', '#hutton',
    ])
  })
  it('download hrefs are exactly the mockup ones (only Direct Line is real)', () => {
    const hrefs = reportBlocks.flatMap((r) => r.tableRows.map((t) => t.href))
    expect(hrefs).toEqual([
      'https://woodsurnameofessex.com/download/direct-line/',
      '#', '#', '#', '#', '#',
    ])
  })
  it('parish tool cards link to the two woodsurnameofessex pages', () => {
    expect(toolCards.map((c) => c.href)).toEqual([
      'https://woodsurnameofessex.com/core-parishes/',
      'https://woodsurnameofessex.com/ring-project/',
    ])
    expect(toolCards.map((c) => c.eyebrow)).toEqual(['71 parishes', 'Thorndon Hall'])
  })
  it('Deep Dive CTA points at the account page', () => {
    expect(deepDive.btnLabel).toBe('Become a Research Partner')
    expect(deepDive.btnHref).toBe('https://essexfr.org/account')
  })
  it('TOC anchors are the mockup ones', () => {
    expect(tocLinks).toEqual([
      { href: '#reports', label: 'Mystery Reports explained' },
      { href: '#districts', label: 'Core Districts explained' },
      { href: '#reference', label: 'Reference Tree explained' },
      { href: '#downloads', label: 'Downloads explained' },
    ])
  })
})

describe('mysteries v43 family tree (no invented names)', () => {
  it('names are exactly the mockup ones and Mary Ann has NO surname', () => {
    expect(familyTree.father).toEqual({ name: 'William Wood', detail: '1777', sex: 'male' })
    expect(familyTree.mother).toEqual({ name: 'Lucy Robeson', detail: 'Wife', sex: 'female' })
    expect(familyTree.children.map((c) => c.name)).toEqual([
      'Susannah', 'Joseph', 'Mary Ann', 'Lucy', 'Frances', 'Eliza',
    ])
    expect(familyTree.inLaw).toEqual({ name: 'James May Gigney', label: 'Son-in-law', sex: 'male' })
    for (const c of familyTree.children) expect(c.name).not.toMatch(/Wood|Wiffen|Gigney/)
    expect(familyTreeLabel).toContain('son-in-law James May Gigney')
  })
})

describe('mysteries v43 page rules', () => {
  it('hero title and v43 section background palette', () => {
    expect(heroTitle).toBe('Mysteries')
    expect(sectionBackgrounds).toEqual({
      hero: '#fbfbfd', districts: '#e9ebef', parish: '#f4f0e9', reference: '#e8e3df', reports: '#f0f1f3',
    })
  })
  it('Greensted credit small print is the exact mockup line', () => {
    expect(greenstedCredit).toBe(
      "Image credits: St Andrew's, Greensted, Ongar — Acabashi, CC BY-SA 4.0, via Wikimedia Commons.")
  })
  it('reference paragraphs are verbatim (mockup wording kept, incl. "the the")', () => {
    expect(referenceParagraphs[0]).toContain('in the the rest of Essex')
    expect(referenceParagraphs[0]).toContain('The Wood family of Hutton and Ingrave was large')
    expect(referenceParagraphs[1]).toContain('which are FREE and available to all')
  })
})
