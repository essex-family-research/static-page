// Learning catalog: Astro is the source of truth. Content was imported from
// the genealogy website catalog with scripts/import-learning.mjs into
// src/data/learning/articles.json (21 articles: 15 imported incl. Acts of
// Parliament assembled from catalog material, plus 6 Research Strategies
// articles added 2026-12-20 under Places / About Ancestors labels).
import articlesJson from './learning/articles.json'
import contextLinksJson from './learning/context-links.json'
import termEntriesJson from './learning/term-entries.json'
import glossaryJson from './learning/glossary.json'

export interface CatalogImage {
  src?: string
  srcset?: string
  width?: number
  height?: number
  alt: string
  title: string
  caption?: string
  context?: string
  dateLabel?: string
  creator?: string
  sourceLabel?: string
  /** source line prefix; defaults to "Source" (mockup v43 uses "Photo" too) */
  sourcePrefix?: string
  sourceUrl?: string
  license?: string
  licenseUrl?: string
  presentation?: 'standard' | 'portrait'
  layout?: 'full' | 'left' | 'right'
  objectPosition?: string
}
export interface CatalogReference {
  label: string
  lead?: string
  note?: string
  url?: string
  group?: 'primary' | 'supporting'
}
export interface CatalogCitation {
  id: string
  title: string
  description: string
  url?: string
  sourceLabel?: string
  eyebrow?: string
  image?: { src: string; alt: string; width?: number; height?: number; credit?: string }
}
export type CatalogBlock =
  | { type: 'heading'; id?: string; level: 2 | 3; text: string }
  | { type: 'paragraph'; text: string; variant?: 'lede' | 'law' }
  | { type: 'figure'; image: CatalogImage }
  | { type: 'figurePair'; images: CatalogImage[] }
  | { type: 'bioList'; entries: { image?: CatalogImage; name: string; dates?: string; text: string }[] }
  | {
      type: 'table'
      table: {
        caption: string; note?: string
        columns: { label: string; align?: 'left' | 'right' }[]
        rows: string[][]; sourceLabel?: string; sourceUrl?: string; sourceNote?: string
      }
    }
  | {
      type: 'pieChart'
      chart: {
        title: string; note?: string; summary?: string
        slices: { label: string; value: number; color?: string }[]
        sourceLabel?: string; sourceUrl?: string; sourceNote?: string
      }
    }
  | { type: 'cardGrid'; title?: string; intro?: string; cards: { title: string; text: string; href?: string }[] }

export interface CatalogArticle {
  slug: string
  title: string
  heading?: string
  subtitle?: string
  description: string
  categoryLabel: string
  /** Sub-label within a section (e.g. Places / About Ancestors under
   *  Research Strategies); shown as the card/header tag when present. */
  label?: string
  publishedAt: string | null
  keywords: string[]
  order: number
  oldPath: string
  sourceNote?: string
  heroImage?: CatalogImage
  blocks: CatalogBlock[]
  references?: CatalogReference[]
  referenceNote?: string
  editorialReview?: { heading?: string; items: string[] }
  citations?: CatalogCitation[]
}

export const articles = articlesJson as unknown as CatalogArticle[]
export const articlePath = (slug: string) => `/learning/${slug}/`
export const canonicalUrl = (slug: string) => `https://essexfr.org/learning/${slug}/`

export const sections = ['Library of Nonconformity', 'Research Strategies', 'Surnames'].map(
  (label) => ({
    label,
    articles: articles.filter((a) => a.categoryLabel === label).sort((x, y) => x.order - y.order),
  }),
)

/** Tag shown on cards/headers: sub-label when present, else the section. */
export const articleTag = (a: CatalogArticle) => a.label ?? a.categoryLabel

/** Card/OG image: hero, else first body image (figure, pair or biography). */
export function cardImage(a: CatalogArticle): CatalogImage | undefined {
  if (a.heroImage?.src) return a.heroImage
  for (const b of a.blocks) {
    if (b.type === 'figure' && b.image.src) return b.image
    if (b.type === 'figurePair') { const f = b.images.find((i) => i.src); if (f) return f }
    if (b.type === 'bioList') { const f = b.entries.find((e) => e.image?.src)?.image; if (f) return f }
  }
  return undefined
}

// --- Inline formatting (ported from the old catalog text.ts) ---
export type InlineSegment =
  | { type: 'text'; text: string }
  | { type: 'link'; text: string; href: string; external: boolean }
  | { type: 'citation'; id: string }
  | { type: 'strong'; segments: InlineSegment[] }
  | { type: 'italic'; segments: InlineSegment[] }

export function parseInline(value: string): InlineSegment[] {
  const segments: InlineSegment[] = []
  let index = 0
  let plain = ''
  const flush = () => { if (plain) { segments.push({ type: 'text', text: plain }); plain = '' } }
  while (index < value.length) {
    const char = value[index]
    if (char === '[' && value[index + 1] === '^') {
      const close = value.indexOf(']', index + 2)
      const id = close > index + 2 ? value.slice(index + 2, close).trim() : ''
      if (close !== -1 && /^[A-Za-z0-9._-]+$/.test(id)) {
        flush(); segments.push({ type: 'citation', id }); index = close + 1; continue
      }
    }
    if (char === '[') {
      const link = readLink(value, index)
      if (link) {
        flush()
        segments.push({ type: 'link', text: link.text, href: link.href, external: /^https?:\/\//i.test(link.href) })
        index = link.end; continue
      }
    }
    if (char === '*' && value[index + 1] === '*') {
      const end = findClosingMarker(value, '**', index + 2)
      if (end > index + 2) {
        flush(); segments.push({ type: 'strong', segments: parseInline(value.slice(index + 2, end)) }); index = end + 2; continue
      }
    }
    if (char === '_') {
      const end = findClosingMarker(value, '_', index + 1)
      if (end > index + 1) {
        flush(); segments.push({ type: 'italic', segments: parseInline(value.slice(index + 1, end)) }); index = end + 1; continue
      }
    }
    plain += char; index += 1
  }
  flush()
  return segments
}
function findClosingMarker(value: string, marker: string, start: number): number {
  let index = start
  while (index < value.length) {
    if (value[index] === '[') {
      if (value[index + 1] === '^') {
        const close = value.indexOf(']', index + 2)
        if (close !== -1) { index = close + 1; continue }
      } else {
        const link = readLink(value, index)
        if (link) { index = link.end; continue }
      }
    }
    if (value.startsWith(marker, index)) return index
    index += 1
  }
  return -1
}
function readLink(value: string, start: number): { text: string; href: string; end: number } | null {
  const closeBracket = value.indexOf(']', start + 1)
  if (closeBracket === -1 || value[closeBracket + 1] !== '(') return null
  let depth = 1
  let index = closeBracket + 2
  while (index < value.length && depth > 0) {
    if (value[index] === '(') depth += 1
    else if (value[index] === ')') depth -= 1
    index += 1
  }
  if (depth !== 0) return null
  const text = value.slice(start + 1, closeBracket)
  let href = value.slice(closeBracket + 2, index - 1).trim()
  if (href.startsWith('<') && href.endsWith('>')) href = href.slice(1, -1)
  if (!href) return null
  return { text, href, end: index }
}

export function inlineToPlainText(segments: readonly InlineSegment[]): string {
  return segments.map((s) =>
    s.type === 'text' || s.type === 'link' ? s.text
    : s.type === 'citation' ? `[${s.id}]`
    : inlineToPlainText(s.segments),
  ).join('')
}
export const inlineToText = (v: string) => inlineToPlainText(parseInline(v)).replace(/\s+/g, ' ').trim()

export function blockToPlainText(block: CatalogBlock): string {
  switch (block.type) {
    case 'heading': return block.text
    case 'paragraph': return inlineToText(block.text)
    case 'figure': return [block.image.title, block.image.caption, block.image.context].filter(Boolean).join(' ')
    case 'figurePair': return block.images.map((i) => [i.title, i.caption].filter(Boolean).join(' ')).join(' ')
    case 'table': return [block.table.caption, block.table.note, ...block.table.rows.map((r) => r.join(' '))].filter(Boolean).join(' ')
    case 'pieChart': return [block.chart.title, block.chart.note, block.chart.summary, ...block.chart.slices.map((s) => `${s.label} ${s.value}%`)].filter(Boolean).join(' ')
    case 'bioList': return block.entries.map((e) => [e.name, e.dates, inlineToText(e.text)].filter(Boolean).join(' ')).join(' ')
    case 'cardGrid': return [block.title, block.intro, ...block.cards.map((c) => `${c.title} ${inlineToText(c.text)}`)].filter(Boolean).join(' ')
  }
}

/** Plain-text projection for the content manifest / research retrieval. */
export function articleToPlainText(article: CatalogArticle, max = 20_000): string {
  const parts = [
    article.heading ?? article.title,
    article.description,
    ...article.blocks.map(blockToPlainText),
    ...(article.citations ?? []).map((c) => `[${c.id}] ${[c.title, c.description, c.url].filter(Boolean).join(' — ')}`),
    ...(article.references ?? []).map((r) => [r.lead, r.label, r.url].filter(Boolean).join(' — ')),
  ]
  return parts.filter(Boolean).join('\n\n').replace(/\s+/g, ' ').trim().slice(0, max)
}
export function articleExcerpt(article: CatalogArticle, max = 320): string {
  const text = articleToPlainText(article, max + 40)
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}
export function articleReadingMinutes(article: CatalogArticle): number {
  const words = articleToPlainText(article).split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / 220))
}

export interface ContextLink {
  eyebrow: string
  title: string
  description: string
  image?: { src: string; alt: string; credit?: string }
  ctaLabel?: string
}
export const contextLinks = contextLinksJson as unknown as Record<string, ContextLink>

/** Popover thumbnails render ~120px wide; request the 330px Wikimedia thumb
 *  instead of a 1280px original (373KB -> tens of KB, no blank beige box). */
export function popoverThumb(src?: string): string | undefined {
  if (!src) return undefined
  return src.replace(/(thumb\.wikimedia\.org\/.*\/)\d+px-/, '$1330px-')
}

/** Curated popover preview for a link, mirroring the old resolveCatalogContextLink. */
/** Term entries keyed by normalized link text: several distinct terms can
 *  share one destination href (e.g. the National Archives nonconformists
 *  guide), so text lookup wins over the href-keyed curated map. */
export const termEntries = termEntriesJson as unknown as Record<string, ContextLink>
export function normalizeHref(href: string): string {
  return href
    .replace(/^https?:\/\/(www\.)?essexfr\.org/i, '')
    .replace(/^http:/i, 'https:')
    .replace(/#.*$/, '')
    .replace(/\/+$/, '')
}
export function contextPreview(href: string, text?: string): ContextLink | undefined {
  const clean = normalizeHref(href)
  if (text) {
    const byText = termEntries[normalizeTermLabel(text)]
    if (byText) {
      // Keep the curated thumbnail/credit from the href entry when the
      // text entry (clearer explanation) has no image of its own.
      const hrefEntry = contextLinks[href] ?? contextLinks[clean] ?? contextLinks[`${clean}/`]
      return byText.image || !hrefEntry?.image ? byText : { ...byText, image: hrefEntry.image }
    }
  }
  const internal = articles.find((a) => `/learning/${a.slug}` === clean)
  if (internal) {
    const img = cardImage(internal)
    return {
      eyebrow: internal.label ?? internal.categoryLabel,
      title: internal.heading ?? internal.title,
      description: internal.description,
      image: img?.src ? { src: img.src, alt: img.alt } : undefined,
      ctaLabel: 'Read the article',
    }
  }
  return contextLinks[href] ?? contextLinks[clean] ?? contextLinks[`${clean}/`]
}

// --- First-occurrence term tracking (one popover underline per entity/article) ---
/** Normalize an entity label: lowercase, trim, collapse spaces, strip trailing possessive. */
export function normalizeTermLabel(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ').replace(/['’]s$/, '').trim()
}
/**
 * Entity identity for dedupe: the preview title when one exists (so "Maldon" /
 * "Maldon's" and case variants collide, and the same entity reached via
 * different hrefs — internal vs wikipedia — collapses), else the normalized
 * href (lowercase, no trailing slash, no #fragment).
 */
export function termKey(href: string, previewTitle?: string): string {
  if (previewTitle) return `title:${normalizeTermLabel(previewTitle)}`
  return `href:${href.trim().toLowerCase().split('#')[0].replace(/\/+$/, '')}`
}
export interface TermTracker {
  /** True the first time a key is claimed in this article; false for repeats. */
  claim(key: string): boolean
}
/** One tracker per article: later occurrences of a claimed entity render as plain text. */
export function createTermTracker(): TermTracker {
  const seen = new Set<string>()
  return {
    claim(key: string): boolean {
      if (seen.has(key)) return false
      seen.add(key)
      return true
    },
  }
}

// --- GLOSSARY terms (approved mockup v5) ---
/** One defined term for one article: the first occurrence in the article
 *  body gets the dotted-underline GLOSSARY popover; later repeats stay plain
 *  text. Definitions and source URLs are editorially approved per article in
 *  src/data/learning/glossary.json (keyed by article slug, listed in article
 *  order) — no other article has content yet. */
export interface GlossaryTerm {
  term: string
  definition: string
  url: string
}
export const glossaryTerms = glossaryJson as unknown as Record<string, GlossaryTerm[]>
/** Defined terms for an article (empty for articles still pending editorial
 *  glossary sourcing — the mechanism renders nothing without data). */
export function glossaryTermsFor(slug: string): GlossaryTerm[] {
  return glossaryTerms[slug] ?? []
}
/** Tracker key for a glossary term: independent of any link href so the same
 *  term dedupes whether its first occurrence is linked or plain text. */
export function glossaryKey(term: GlossaryTerm | string): string {
  return `gloss:${normalizeTermLabel(typeof term === 'string' ? term : term.term)}`
}
/** Exact (case-insensitive, word-boundary) match of a defined term against a
 *  link/segment label, e.g. "Quarter Sessions" matches but "Quarterly
 *  Sessions" does not. */
export function matchGlossaryTerm(
  terms: GlossaryTerm[],
  label: string,
): GlossaryTerm | undefined {
  const normalized = normalizeTermLabel(label)
  return terms.find((t) => normalizeTermLabel(t.term) === normalized)
}
const isWordChar = (ch: string | undefined): boolean => !!ch && /[\p{L}\p{N}]/u.test(ch)
/** Earliest word-bounded occurrence of any defined term inside a plain-text
 *  segment, so a term is wrapped at its FIRST occurrence in the article even
 *  when it is not a link. */
export function findGlossaryInText(
  terms: GlossaryTerm[],
  text: string,
): { term: GlossaryTerm; index: number; match: string } | undefined {
  const hay = text.toLowerCase()
  let best: { term: GlossaryTerm; index: number; match: string } | undefined
  for (const term of terms) {
    const needle = term.term.toLowerCase()
    let from = 0
    for (;;) {
      const index = hay.indexOf(needle, from)
      if (index === -1) break
      from = index + needle.length
      if (isWordChar(text[index - 1]) || isWordChar(text[index + needle.length])) continue
      if (!best || index < best.index) {
        best = { term, index, match: text.slice(index, index + needle.length) }
      }
      break
    }
  }
  return best
}

/**
 * Every article gets a hero. Nine catalog articles have no heroImage, so
 * their first body image is promoted (the tithe map for the Wiffen name
 * history, which reads better than the newspaper clipping).
 */
const heroOverrides: Record<string, string> = {
  'history-of-the-wiffen-name': 'wiffen-wood-farms-tithe-map-1839',
}
export function heroImageFor(a: CatalogArticle): CatalogImage | undefined {
  if (a.heroImage?.src) return a.heroImage
  const override = heroOverrides[a.slug]
  if (override) {
    for (const b of a.blocks) {
      if (b.type === 'figure' && b.image.src?.includes(override)) return b.image
    }
  }
  return cardImage(a)
}

/** Body blocks with the promoted hero figure removed to avoid duplication. */
export function bodyBlocks(a: CatalogArticle): CatalogBlock[] {
  if (a.heroImage?.src) return a.blocks
  const hero = heroImageFor(a)
  let removed = false
  return a.blocks.filter((b) => {
    if (!removed && b.type === 'figure' && hero && b.image.src === hero.src) {
      removed = true
      return false
    }
    return true
  })
}

/** Related pool: same sub-label first, then same section, then the rest,
 *  up to 8 for the slideshow. */
export function relatedArticles(a: CatalogArticle, max = 8): CatalogArticle[] {
  const others = articles.filter((x) => x.slug !== a.slug)
  const sameLabel = a.label ? others.filter((x) => x.label === a.label) : []
  const sameSection = others.filter(
    (x) => x.categoryLabel === a.categoryLabel && !sameLabel.includes(x),
  )
  const rest = others.filter((x) => x.categoryLabel !== a.categoryLabel)
  return [...sameLabel, ...sameSection, ...rest].slice(0, max)
}
