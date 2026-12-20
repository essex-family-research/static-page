import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  articles, sections, articlePath, canonicalUrl, cardImage, heroImageFor, bodyBlocks, relatedArticles, contextPreview,
  articleToPlainText, parseInline, inlineToText,
} from '../../src/data/learning'
import { buildManifest } from '../../src/lib/manifest'

const EXPECTED_SLUGS = [
  'explore-nonconformity-in-essex', 'acts-of-parliament', 'catholic-history',
  'catholic-parishes', 'petre-family', 'protestant-tradition', 'protestant-parishes',
  'dissenting-voices', 'church-attendance-and-its-social-network',
  'geography-of-the-wood-surname', 'wood-honorable-mention', 'history-of-the-wood-name',
  'geography-of-the-wiffen-surname', 'history-of-the-wiffen-name', 'honorable-mention',
]

describe('learning catalog data', () => {
  it('has exactly the 15 articles in section order', () => {
    expect(articles.map((a) => a.slug)).toEqual(EXPECTED_SLUGS)
    expect(sections.map((s) => [s.label, s.articles.length])).toEqual([
      ['Library of Nonconformity', 7],
      ['Research Strategies', 2],
      ['Surnames', 6],
    ])
  })
  it('every article has title, description, blocks and non-empty plain text', () => {
    for (const a of articles) {
      expect(a.title.length, a.slug).toBeGreaterThan(3)
      expect(a.description.length, a.slug).toBeGreaterThan(30)
      expect(a.blocks.length, a.slug).toBeGreaterThan(2)
      expect(articleToPlainText(a).length, a.slug).toBeGreaterThan(400)
      expect(cardImage(a)?.src, a.slug).toMatch(/^https:\/\/public-media\.essexfr\.org\/media\/staging\/astro-public\/learning\/.+\.webp$/)
    }
  })
  it('all images point at R2 learning prefix with alt text', () => {
    const walk = (o: any) => {
      if (!o || typeof o !== 'object') return
      if (typeof o.src === 'string' && o.src.includes('astro-public')) {
        expect(o.src).toContain('/media/staging/astro-public/learning/')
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
  it('acts-of-parliament is flagged as assembled from catalog material', () => {
    const acts = articles.find((a) => a.slug === 'acts-of-parliament')!
    expect(acts.sourceNote).toMatch(/Payload CMS/)
    expect(acts.oldPath).toBe('/posts/acts-of-parliament')
  })
  it('inline parser handles links, citations, strong and italic', () => {
    const segs = parseInline('A [link](/learning/x/) and **bold** _it_ [^1] end')
    expect(segs.map((s) => s.type)).toEqual(['text', 'link', 'text', 'strong', 'text', 'italic', 'text', 'citation', 'text'])
    expect(inlineToText('A [link](/x/) [^2]')).toBe('A link [2]')
  })
})

describe('redirect map', () => {
  const redirects = JSON.parse(readFileSync(new URL('../../docs/redirects.json', import.meta.url), 'utf8'))
  it('maps all 15 old URLs to new learning URLs with 301', () => {
    expect(redirects.redirects).toHaveLength(15)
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
  it('is schemaVersion 1 with homepage + 15 learning + mysteries', () => {
    expect(manifest.schemaVersion).toBe(1)
    expect(manifest.sourceProject).toBe('static-page')
    expect(manifest.items).toHaveLength(17)
    expect(manifest.items.filter((i) => i.sourceType === 'learning-article')).toHaveLength(15)
    expect(manifest.items[0].sourceType).toBe('homepage')
    expect(manifest.items[16].sourceType).toBe('mysteries')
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
    expect(docs.items).toHaveLength(17)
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
