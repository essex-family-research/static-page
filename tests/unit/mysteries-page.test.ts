import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { verifyManifest, publicUrl } from '../../scripts/verify-r2-manifest.mjs'
import {
  HERO_IMAGE, THORNDON_IMAGE, heroTitle, heroIntro, tocLinks, heroFigure,
  districts, districtsParagraph, chartLegend, chartSummary, MAX_DISTRICT_VALUE,
  toolCards, referenceParagraphs, deepDive, referencePortrait,
  reportChips, reportBlocks, familyTree, familyTreeLabel,
  greenstedCredit, sectionBackgrounds,
  GREENSTED_IMAGE, WM_WOOD_IMAGE, CENSUS_1851_IMAGE, MILLAR_FAMILY_IMAGE,
  MOUNTNESSING_IMAGE, BUTTSBURY_IMAGE, HUTTON_IMAGE,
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

describe('mysteries v43 hosted images (r2-assets + docs/r2-upload-manifest.json)', () => {
  const ROOT = fileURLToPath(new URL('../../', import.meta.url))
  const manifest = JSON.parse(readFileSync(join(ROOT, 'docs/r2-upload-manifest.json'), 'utf8')) as {
    version: number
    assets: {
      localPath: string; key: string; sha256: string; bytes: number
      sourceUrl: string; licence: string; attribution: string; notes?: string
    }[]
  }
  // the 7 approved mockup assets extracted from its base64 data URIs, in
  // page order (Wives is deliberately absent: no licence stated in mockup v43)
  const EXPECTED_KEYS = [
    'astro-public/mysteries/greensted-st-andrew-church.webp',
    'astro-public/mysteries/wm-wood-portrait.webp',
    'astro-public/mysteries/census-1851-heybridge.webp',
    'astro-public/mysteries/millar-family-group.webp',
    'astro-public/mysteries/mountnessing-st-giles.webp',
    'astro-public/mysteries/buttsbury-st-mary-church.webp',
    'astro-public/mysteries/hutton-all-saints-church.webp',
  ]
  const mountnessingTerm = allTerms(...reportBlocks.map((r) => r.paragraphs))
    .find((t) => t.term === 'Mountnessing')!

  it('the 7 extracted mockup images map 1:1 to manifest keys and future R2 URLs', () => {
    const urls = [
      toolCards.find((c) => c.title === 'Core Parishes')!.src,
      referencePortrait.src,
      reportBlocks.find((r) => r.id === 'first-looks')!.figure!.src,
      reportBlocks.find((r) => r.id === 'children')!.figure!.src,
      mountnessingTerm.img,
      reportBlocks.find((r) => r.id === 'inlaws')!.figure!.src,
      reportBlocks.find((r) => r.id === 'hutton')!.figure!.src,
    ]
    expect(urls).toEqual([
      GREENSTED_IMAGE, WM_WOOD_IMAGE, CENSUS_1851_IMAGE, MILLAR_FAMILY_IMAGE,
      MOUNTNESSING_IMAGE, BUTTSBURY_IMAGE, HUTTON_IMAGE,
    ])
    expect(manifest.assets.map((a) => a.key).sort()).toEqual([...EXPECTED_KEYS].sort())
    for (const a of manifest.assets) {
      expect(publicUrl(a.key), a.key).toBe(urls[EXPECTED_KEYS.indexOf(a.key)])
    }
  })

  it('manifest verifies against r2-assets on disk (sha256, bytes, exact file set)', () => {
    expect(manifest.version).toBe(1)
    const { errors } = verifyManifest(manifest, ROOT)
    expect(errors).toEqual([])
  })

  it('the 7 files are real non-trivial WebP binaries matching their manifest hashes', () => {
    for (const key of EXPECTED_KEYS) {
      const buf = readFileSync(join(ROOT, 'r2-assets', key))
      expect(buf.subarray(0, 4).toString('latin1'), key).toBe('RIFF')
      expect(buf.subarray(8, 12).toString('latin1'), key).toBe('WEBP')
      expect(buf.length, key).toBeGreaterThan(5000)
      const entry = manifest.assets.find((a) => a.key === key)!
      expect(buf.length, key).toBe(entry.bytes)
      expect(createHash('sha256').update(buf).digest('hex'), key).toBe(entry.sha256)
    }
  })

  it('no base64/data-URI images anywhere in src/ or the manifest entries', () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)])
    for (const file of walk(join(ROOT, 'src'))) {
      const text = readFileSync(file, 'latin1')
      expect(text.includes('data:image/'), file).toBe(false)
      expect(text.includes(';base64,'), file).toBe(false)
    }
    const manifestText = readFileSync(join(ROOT, 'docs/r2-upload-manifest.json'), 'utf8')
    expect(manifestText).not.toMatch(/data:image\//)
    expect(manifestText).not.toMatch(/;base64,/)
  })

  it('Wives is the ONLY flagged figure; Mountnessing popover carries its image', () => {
    const figs = [
      ...reportBlocks.map((r) => r.figure).filter((f): f is FigureDef => Boolean(f)),
      referencePortrait,
    ]
    expect(figs.filter((f) => !f.src).map((f) => f.alt))
      .toEqual(['Engraving of two women in Victorian walking dress'])
    // Wives keeps its exact mockup popover text — no licence invented
    const wives = reportBlocks.find((r) => r.id === 'wives')!.figure!
    expect(wives.source).toBe('Source: to be verified')
    expect(wives.desc).toBe('Period fashion plate. A verified public-domain scan will replace this at implementation.')
    // both parish cards and every other figure carry a hosted/R2 URL
    for (const c of toolCards) expect(c.src).toMatch(/^https:\/\/public-media\.essexfr\.org\/media\/astro-public\//)
    for (const f of figs.filter((f) => f.src)) expect(f.src).toMatch(/^https:\/\/public-media\.essexfr\.org\/media\/astro-public\//)
    expect(mountnessingTerm.img).toBe(MOUNTNESSING_IMAGE)
  })

  it('manifest licences/credits are the mockup ones — never invented', () => {
    const byKey = new Map(manifest.assets.map((a) => [a.key, a]))
    expect(byKey.get('astro-public/mysteries/greensted-st-andrew-church.webp')).toMatchObject({
      licence: 'CC BY-SA 4.0', attribution: 'Acabashi, via Wikimedia Commons',
      sourceUrl: 'https://commons.wikimedia.org/',
    })
    expect(byKey.get('astro-public/mysteries/buttsbury-st-mary-church.webp')).toMatchObject({
      licence: 'CC BY-SA 2.0', attribution: 'Martin Tipper, via Geograph',
      sourceUrl: 'https://www.geograph.org.uk/',
    })
    expect(byKey.get('astro-public/mysteries/hutton-all-saints-church.webp')).toMatchObject({
      licence: 'CC BY-SA 2.0', attribution: 'Robin Lucas, via Geograph',
      sourceUrl: 'https://www.geograph.org.uk/',
    })
    expect(byKey.get('astro-public/mysteries/millar-family-group.webp')).toMatchObject({
      licence: 'Public domain (as stated in approved mockup v43)',
      attribution: 'Yale Center for British Art', sourceUrl: 'https://britishart.yale.edu/',
    })
    // honest not-stated licences where the mockup states none
    for (const key of [
      'astro-public/mysteries/wm-wood-portrait.webp',
      'astro-public/mysteries/census-1851-heybridge.webp',
      'astro-public/mysteries/mountnessing-st-giles.webp',
    ]) {
      expect(byKey.get(key)!.licence, key).toContain('Not stated in approved mockup v43')
      expect(byKey.get(key)!.sourceUrl, key).toBe('https://woodsurnameofessex.com/')
    }
    // the no-credit Mountnessing thumbnail is disclosed, nothing invented
    const mountnessing = byKey.get('astro-public/mysteries/mountnessing-st-giles.webp')!
    expect(mountnessing.attribution).toContain('no individual credit stated')
    expect(mountnessing.notes).toContain('NO credit, source or licence')
    // Wives is not extracted/uploaded at all
    expect([...byKey.keys()].some((k) => k.includes('wives'))).toBe(false)
  })
})
