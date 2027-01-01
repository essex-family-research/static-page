import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  articles, sections, articlePath, canonicalUrl, cardImage, heroImageFor, bodyBlocks, relatedArticles, contextPreview, articleTag,
  articleToPlainText, parseInline, inlineToText,
  termKey, createTermTracker,
  glossaryTermsFor, glossaryKey, matchGlossaryTerm, findGlossaryInText,
  type CatalogArticle, type InlineSegment,
} from '../../src/data/learning'
import { buildManifest } from '../../src/lib/manifest'

const EXPECTED_SLUGS = [
  'explore-nonconformity-in-essex', 'acts-of-parliament', 'catholic-history',
  'catholic-parishes', 'petre-family', 'protestant-tradition', 'protestant-parishes',
  'dissenting-voices', 'church-attendance-and-its-social-network',
  'stories-of-wood-families-before-1852', 'trades-land-and-economics',
  'land-records', 'places-of-worship-in-essex',
  'why-public-houses-matter-to-family-historians',
  'phillimore-atlas-and-the-borders-of-essex',
  'geography-of-the-wood-surname', 'wood-honorable-mention', 'history-of-the-wood-name',
  'geography-of-the-wiffen-surname', 'history-of-the-wiffen-name', 'honorable-mention',
]

describe('learning catalog data', () => {
  it('has exactly the 21 articles in section order', () => {
    expect(articles.map((a) => a.slug)).toEqual(EXPECTED_SLUGS)
    expect(sections.map((s) => [s.label, s.articles.length])).toEqual([
      ['Library of Nonconformity', 7],
      ['Research Strategies', 8],
      ['Surnames', 6],
    ])
  })
  it('every article has title, description, blocks and non-empty plain text', () => {
    for (const a of articles) {
      expect(a.title.length, a.slug).toBeGreaterThan(3)
      expect(a.description.length, a.slug).toBeGreaterThan(30)
      expect(a.blocks.length, a.slug).toBeGreaterThan(2)
      expect(articleToPlainText(a).length, a.slug).toBeGreaterThan(400)
      expect(cardImage(a)?.src, a.slug).toMatch(/^\/media\/astro-public\/learning\/.+\.webp$/)
    }
  })
  it('all images point at R2 learning prefix with alt text', () => {
    const walk = (o: any) => {
      if (!o || typeof o !== 'object') return
      if (typeof o.src === 'string' && o.src.includes('astro-public')) {
        expect(o.src).toContain('/media/astro-public/learning/')
        expect(o.alt?.length).toBeGreaterThan(3)
      }
      Object.values(o).forEach(walk)
    }
    articles.forEach(walk)
  })
  it('internal links rewritten to /learning/<slug>/, no old paths remain', () => {
    const json = JSON.stringify(articles)
    expect(json).not.toContain('](/learning-library-of-nonconformity/')
    expect(json).not.toContain('](/learning-surnames/')
    expect(json).not.toContain('](/learning-research-strategies/')
    expect(json).not.toContain('](/posts/acts-of-parliament)')
    expect(json).toContain('/learning/acts-of-parliament/')
  })
  it('acts-of-parliament keeps the old post path and has no editorial note', () => {
    const acts = articles.find((a) => a.slug === 'acts-of-parliament')!
    expect(acts.sourceNote).toBeUndefined()
    expect(acts.oldPath).toBe('/posts/acts-of-parliament')
  })
  it('Research Strategies sub-labels: Places x4, About Ancestors x2, tag + related', () => {
    const rs = sections.find((s) => s.label === 'Research Strategies')!
    expect(rs.articles.map((a) => a.slug)).toEqual([
      'dissenting-voices', 'church-attendance-and-its-social-network',
      'stories-of-wood-families-before-1852', 'trades-land-and-economics',
      'land-records', 'places-of-worship-in-essex',
      'why-public-houses-matter-to-family-historians',
      'phillimore-atlas-and-the-borders-of-essex',
    ])
    const labelled = rs.articles.filter((a) => a.label)
    expect(labelled.filter((a) => a.label === 'Places')).toHaveLength(4)
    expect(labelled.filter((a) => a.label === 'About Ancestors')).toHaveLength(2)
    for (const a of labelled) expect(articleTag(a)).toBe(a.label)
    for (const a of articles.filter((x) => !x.label)) expect(articleTag(a)).toBe(a.categoryLabel)
    const land = articles.find((a) => a.slug === 'land-records')!
    expect(relatedArticles(land).slice(0, 3).map((a) => a.label)).toEqual(['Places', 'Places', 'Places'])
    const stories = articles.find((a) => a.slug === 'stories-of-wood-families-before-1852')!
    expect(relatedArticles(stories)[0].slug).toBe('trades-land-and-economics')
    const manifest = buildManifest(new Date('2026-12-20T00:00:00Z'))
    const item = manifest.items.find((i) => i.slug === 'land-records')!
    expect(item.topics).toContain('Research Strategies')
    expect(item.topics).toContain('Places')
  })
  it('six Research Strategies articles: magazine figure layout (Michael 2026-12-20)', () => {
    const slugs = [
      'stories-of-wood-families-before-1852', 'trades-land-and-economics',
      'land-records', 'places-of-worship-in-essex',
      'why-public-houses-matter-to-family-historians',
      'phillimore-atlas-and-the-borders-of-essex',
    ]
    for (const slug of slugs) {
      const a = articles.find((x) => x.slug === slug)!
      // no clustered images: no figure/figurePair adjacent to another figure block
      for (let i = 0; i + 1 < a.blocks.length; i++) {
        const pair = [a.blocks[i].type, a.blocks[i + 1].type]
        expect(pair.every((t) => t === 'figure' || t === 'figurePair'), slug).toBe(false)
      }
      expect(a.blocks.some((b) => b.type === 'figurePair'), slug).toBe(false)
      // in-body figures alternate left/right starting left, none full-width
      const layouts = a.blocks
        .filter((b) => b.type === 'figure')
        .map((b) => (b.type === 'figure' ? b.image.layout : undefined))
      expect(layouts.length, slug).toBeGreaterThan(0)
      expect(layouts, slug).toEqual(layouts.map((_, i) => (i % 2 === 0 ? 'left' : 'right')))
    }
  })
  it('inline parser handles links, citations, strong and italic', () => {
    const segs = parseInline('A [link](/learning/x/) and **bold** _it_ [^1] end')
    expect(segs.map((s) => s.type)).toEqual(['text', 'link', 'text', 'strong', 'text', 'italic', 'text', 'citation', 'text'])
    expect(inlineToText('A [link](/x/) [^2]')).toBe('A link [2]')
  })
})

describe('redirect map', () => {
  const redirects = JSON.parse(readFileSync(new URL('../../docs/redirects.json', import.meta.url), 'utf8'))
  it('maps all 21 old URLs to new learning URLs with 301', () => {
    expect(redirects.redirects).toHaveLength(21)
    for (const a of articles) {
      const r = redirects.redirects.find((x: any) => x.from === a.oldPath)
      expect(r, a.slug).toBeTruthy()
      expect(r.to).toBe(articlePath(a.slug))
      expect(r.status).toBe(301)
    }
  })
})

describe('content manifest', () => {
  const manifest = buildManifest(new Date('2026-12-19T00:00:00Z'))
  it('is schemaVersion 1 with homepage + 21 learning + mysteries', () => {
    expect(manifest.schemaVersion).toBe(1)
    expect(manifest.sourceProject).toBe('static-page')
    expect(manifest.items).toHaveLength(23)
    expect(manifest.items.filter((i) => i.sourceType === 'learning-article')).toHaveLength(21)
    expect(manifest.items[0].sourceType).toBe('homepage')
    expect(manifest.items[22].sourceType).toBe('mysteries')
  })
  it('every item has canonical URL, plain text, hash, topics, citations array', () => {
    for (const item of manifest.items) {
      expect(item.canonicalUrl).toMatch(/^https:\/\/essexfr\.org\//)
      expect(item.plainText.length).toBeGreaterThan(200)
      expect(item.excerpt.length).toBeGreaterThan(50)
      expect(item.contentHash).toMatch(/^[0-9a-f]{64}$/)
      expect(item.status).toBe('published')
      expect(item.topics.length).toBeGreaterThan(0)
      expect(Array.isArray(item.citations)).toBe(true)
    }
    const catholic = manifest.items.find((i) => i.slug === 'catholic-history')!
    expect(catholic.canonicalUrl).toBe(canonicalUrl('catholic-history'))
    expect(catholic.citations.length).toBeGreaterThan(0)
  })
  it('committed docs snapshot matches the schema', () => {
    const docs = JSON.parse(readFileSync(new URL('../../docs/content-manifest.json', import.meta.url), 'utf8'))
    expect(docs.schemaVersion).toBe(1)
    expect(docs.items).toHaveLength(23)
  })
})

/** Mirror of the Inline.astro render walk: which links become term-links. */
function termLinkCounts(a: CatalogArticle) {
  const tracker = createTermTracker()
  const keys = new Set<string>()
  let previewLinks = 0
  let claimed = 0
  let repeats = 0
  const walk = (segs: InlineSegment[]) => {
    for (const s of segs) {
      if (s.type === 'strong' || s.type === 'italic') walk(s.segments)
      else if (s.type === 'link') {
        const preview = contextPreview(s.href)
        if (!preview) continue
        previewLinks += 1
        const key = termKey(s.href, preview.title)
        keys.add(key)
        if (tracker.claim(key)) claimed += 1
        else repeats += 1
      }
    }
  }
  for (const b of bodyBlocks(a)) {
    if (b.type === 'paragraph') walk(parseInline(b.text))
    else if (b.type === 'bioList') for (const e of b.entries) walk(parseInline(e.text))
    else if (b.type === 'cardGrid') {
      if (b.intro) walk(parseInline(b.intro))
      for (const c of b.cards) walk(parseInline(c.text))
    }
  }
  return { previewLinks, claimed, repeats, uniqueEntities: keys.size }
}

describe('first-occurrence term dedupe', () => {
  it('termKey treats possessive and case variants as one entity', () => {
    expect(termKey('https://en.wikipedia.org/wiki/Maldon', "Maldon's")).toBe(termKey('/x/', 'Maldon'))
    expect(termKey('https://en.wikipedia.org/wiki/Maldon', '  MALDON ')).toBe(termKey('/x/', 'maldon'))
    expect(termKey('/a/', 'Quaker  Meeting House')).toBe(termKey('/b/', 'quaker meeting house'))
  })
  it('termKey dedupes the same title reached via different hrefs', () => {
    expect(termKey('https://en.wikipedia.org/wiki/Maldon', 'Maldon'))
      .toBe(termKey('/learning/explore-nonconformity-in-essex/', 'Maldon'))
  })
  it('termKey falls back to normalized href when there is no preview', () => {
    expect(termKey('https://example.org/Thing/')).toBe(termKey('https://example.org/thing'))
    expect(termKey('https://example.org/thing#part')).toBe(termKey('https://example.org/thing'))
    expect(termKey('https://example.org/thing')).not.toBe(termKey('https://example.org/other'))
  })
  it('tracker claims each key once; repeats return false', () => {
    const tracker = createTermTracker()
    expect(tracker.claim('title:maldon')).toBe(true)
    expect(tracker.claim('title:maldon')).toBe(false)
    expect(tracker.claim('title:maldon')).toBe(false)
    expect(tracker.claim('title:essex')).toBe(true)
  })
  it('trackers are independent per article', () => {
    const one = createTermTracker()
    const two = createTermTracker()
    expect(one.claim('title:maldon')).toBe(true)
    expect(two.claim('title:maldon')).toBe(true)
  })
  it('total term-links after dedupe = unique entities per article', () => {
    const totals = { previewLinks: 0, claimed: 0, repeats: 0 }
    for (const a of articles) {
      const counts = termLinkCounts(a)
      // one popover term per distinct entity, later repeats are plain text
      expect(counts.claimed, a.slug).toBe(counts.uniqueEntities)
      expect(counts.claimed + counts.repeats, a.slug).toBe(counts.previewLinks)
      totals.previewLinks += counts.previewLinks
      totals.claimed += counts.claimed
      totals.repeats += counts.repeats
    }
    // Popover completeness (Michael 2026-12-20): href normalization
    // (trailing slash / #fragment / absolute essexfr.org) plus text-keyed
    // term entries mean every article link now resolves to a popover, and
    // church-attendance gained 7 place/term links (Castle Hedingham,
    // Coggeshall, Colchester, Maldon, Southend, Dukinfield, Congregational).
    // Six Research Strategies articles added 2026-12-20 (Places /
    // About Ancestors labels) bring the totals to 380 preview links,
    // 326 first-occurrence underlines, 54 repeats plain.
    // Reader review 2026-12-20: repaired link destinations kept their
    // context-link previews (URL-encoded John Owen, Pilgrims_Hatch, and
    // Cedd/Tilty/Wool_church/Advowson/Baptistery key renames) and new
    // first-occurrence term links (Quarter Sessions, Act of Supremacy,
    // Papistry, Glorious Revolution, Jesuit, Hundred Rolls, fief, forest
    // law, Dissolution of the Monasteries, One Name Study, lay
    // impropriators, chancel, nave, chapel-of-ease, sureties, Prerogative
    // Court of Canterbury, CAMPOP, muster rolls, and the five next-step
    // closing paragraphs) give 398 preview links,
    // 345 first-occurrence underlines, 53 repeats plain.
    expect(totals).toEqual({ previewLinks: 398, claimed: 345, repeats: 53 })
  })
})

describe('glossary terms (approved mockup v5)', () => {
  it('catholic-history defines the four approved terms with sources', () => {
    const terms = glossaryTermsFor('catholic-history')
    expect(terms.map((t) => t.term)).toEqual([
      'Act of Uniformity',
      'Quarter Sessions',
      'recusancy',
      'Emancipation Act',
    ])
    expect(terms[0].url).toBe('https://www.parliament.uk')
    expect(terms[1].url).toBe('https://www.nationalarchives.gov.uk')
    expect(terms[2].url).toBe('https://www.nationalarchives.gov.uk')
    expect(terms[3].url).toBe('https://www.legislation.gov.uk')
    for (const t of terms) {
      expect(t.definition.length).toBeGreaterThan(40)
      expect(t.url).toMatch(/^https:\/\//)
    }
  })
  it('only catholic-history has glossary content; the other 20 articles are pending', () => {
    const withGlossary = articles.filter((a) => glossaryTermsFor(a.slug).length > 0)
    expect(withGlossary.map((a) => a.slug)).toEqual(['catholic-history'])
    expect(articles.length).toBe(21)
  })
  it('link labels match only the exact defined term (word-boundary case-insensitive)', () => {
    const terms = glossaryTermsFor('catholic-history')
    expect(matchGlossaryTerm(terms, 'Act of Uniformity')?.url).toBe('https://www.parliament.uk')
    expect(matchGlossaryTerm(terms, 'RECUSANCY')?.term).toBe('recusancy')
    expect(matchGlossaryTerm(terms, 'Quarterly Sessions')).toBeUndefined()
    expect(matchGlossaryTerm(terms, 'Emancipation Acts')).toBeUndefined()
  })
  it('a glossary key is claimed once per article, so repeats stay plain', () => {
    const terms = glossaryTermsFor('catholic-history')
    const tracker = createTermTracker()
    expect(tracker.claim(glossaryKey(terms[1]))).toBe(true)
    expect(tracker.claim(glossaryKey('Quarter Sessions'))).toBe(false)
    expect(glossaryKey('Quarter Sessions')).toBe(glossaryKey('quarter sessions'))
  })
  it('plain-text lookup finds the earliest word-bounded occurrence only', () => {
    const terms = glossaryTermsFor('catholic-history')
    const text = 'Refusing attendance was recusancy, and recusants suffered fines.'
    const hit = findGlossaryInText(terms, text)
    expect(hit?.term.term).toBe('recusancy')
    expect(text.slice(hit!.index, hit!.index + hit!.match.length)).toBe('recusancy')
    expect(findGlossaryInText(terms, 'recusancyrules')).toBeUndefined()
    expect(findGlossaryInText(terms, 'A quarter-session court')).toBeUndefined()
    expect(findGlossaryInText(terms, 'No defined term here')).toBeUndefined()
  })
})

describe('readability audit fixes', () => {
  it('every article has a hero image', () => {
    for (const a of articles) expect(heroImageFor(a)?.src, a.slug).toBeTruthy()
  })
  it('promoted hero figure is not duplicated in the body', () => {
    for (const a of articles.filter((x) => !x.heroImage)) {
      const hero = heroImageFor(a)!
      const dupes = bodyBlocks(a).filter((b) => b.type === 'figure' && b.image.src === hero.src)
      expect(dupes, a.slug).toHaveLength(0)
    }
  })
  it('related pool has up to 8, same section first', () => {
    const rel = relatedArticles(articles[0])
    expect(rel.length).toBeGreaterThan(3)
    expect(rel[0].categoryLabel).toBe(articles[0].categoryLabel)
  })
  it('context previews resolve for curated terms and internal articles', () => {
    expect(contextPreview('https://en.wikipedia.org/wiki/Act_of_Uniformity_1662')?.title).toBeTruthy()
    expect(contextPreview('/learning/catholic-history/')?.ctaLabel).toBe('Read the article')
  })
})

describe('protestant-parishes dedicated hero (Workflow v3 stage 1, 2026-12-21)', () => {
  it('hero is the Eld Lane R2 image with complete CC BY 4.0 attribution', () => {
    const a = articles.find((x) => x.slug === 'protestant-parishes')!
    const hero = a.heroImage!
    expect(hero.src).toBe(
      'https://public-media.essexfr.org/media/staging/astro-public/learning/worship-eld-lane-colchester-720.webp')
    expect(hero.srcset).toContain('worship-eld-lane-colchester-480.webp 480w')
    expect(hero.layout).toBe('full')
    expect(hero.alt.length).toBeGreaterThan(3)
    expect(hero.title.length).toBeGreaterThan(3)
    expect(hero.caption?.length).toBeGreaterThan(10)
    expect(hero.creator).toBeTruthy()
    expect(hero.sourceLabel).toBeTruthy()
    expect(hero.sourceUrl).toBe('https://commons.wikimedia.org/wiki/File:Colchester_Baptist_Church.jpg')
    expect(hero.license).toBe('CC BY 4.0')
    expect(hero.licenseUrl).toBe('https://creativecommons.org/licenses/by/4.0')
  })
  it('Coggeshall chapel figure stays in the body; hero not duplicated there', () => {
    const a = articles.find((x) => x.slug === 'protestant-parishes')!
    const body = bodyBlocks(a)
    expect(body.some((b) => b.type === 'figure'
      && b.image.src?.includes('protestant-parishes-coggeshall-chapel'))).toBe(true)
    expect(body.some((b) => b.type === 'figure' && b.image.src === a.heroImage?.src)).toBe(false)
  })
})

describe('popover thumbnail data (2026-12-20 broken-thumbnail regression)', () => {
  it('every R2 popover image references a variant that exists in article data', () => {
    // Root cause of the blue-"?" thumbnails: context-links pointed at
    // "-960.webp" variants that were never uploaded (only 720/640/425
    // exist on R2). A popover image must reuse an image variant already
    // referenced by article figures, so a size suffix can never be
    // invented without the file existing. Two verified exceptions are
    // uploaded at 960 but only used at 720 in articles.
    const articlesJson = readFileSync(new URL('../../src/data/learning/articles.json', import.meta.url), 'utf8')
    const contextLinks = JSON.parse(
      readFileSync(new URL('../../src/data/learning/context-links.json', import.meta.url), 'utf8'))
    const verifiedExceptions = new Set([
      '/media/astro-public/learning/dengie-crops-960.webp',
      '/media/astro-public/learning/essex-countryside-960.webp',
    ])
    const offenders: string[] = []
    for (const entry of Object.values<any>(contextLinks)) {
      const src = entry?.image?.src
      if (typeof src === 'string' && src.startsWith('/media/astro-public/')
          && !articlesJson.includes(src) && !verifiedExceptions.has(src)) {
        offenders.push(`${entry.title}: ${src}`)
      }
    }
    expect(offenders).toEqual([])
  })
})
