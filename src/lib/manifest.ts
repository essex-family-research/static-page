// Versioned content manifest for the research/RAG index: every public page
// this project owns, as plain text with citations, so the Hetzner side can
// ingest Astro content without scraping HTML.
import { createHash } from 'node:crypto'
import { articles, articleToPlainText, articleExcerpt, canonicalUrl } from '../data/learning'
import {
  heroTitle, heroIntro, tocLinks, districtsHeading, chartTitle, districts,
  districtsParagraph, parishToolsHeading, toolCards, referenceHeading,
  referenceParagraphs, deepDive, reportsHeading, reportBlocks,
  familyTree, greenstedCredit, type Seg,
} from '../data/mysteries-page'

export interface ManifestItem {
  sourceProject: 'static-page'
  sourceType: 'homepage' | 'learning-article' | 'mysteries'
  sourceId: string
  slug: string
  canonicalUrl: string
  title: string
  excerpt: string
  plainText: string
  publishedAt: string | null
  updatedAt: string
  contentHash: string
  status: 'published'
  topics: string[]
  citations: { id: string; title: string; url: string | null }[]
}
export interface ContentManifest {
  schemaVersion: 1
  generatedAt: string
  sourceProject: 'static-page'
  items: ManifestItem[]
}

const hash = (text: string) => createHash('sha256').update(text).digest('hex')

const segText = (segs: Seg[]) => segs.map((s) => (typeof s === 'string' ? s : s.term)).join('')

// Mysteries plain text — mockup v43 page content (src/data/mysteries-page.ts,
// the page's real content source since the v43 redesign).
function mysteriesPlainText(): string {
  const parts: string[] = [
    heroTitle,
    segText(heroIntro),
    ...tocLinks.map((l) => l.label),
    districtsHeading,
    chartTitle,
    districts.map((d) => `${d.name} ${d.value}`).join(', '),
    segText(districtsParagraph),
    parishToolsHeading,
    ...toolCards.map((c) => `${c.title}. ${c.desc}`),
    referenceHeading,
    ...referenceParagraphs,
    `${deepDive.kicker}. ${deepDive.text}`,
    reportsHeading,
    ...reportBlocks.map((r) =>
      [
        r.title,
        segText(r.paragraphs),
        `${r.includesLead} ${r.includesItems.join(', ')}. ${r.includesTail}`,
        ...r.tableRows.map((t) => `${t.title}. ${t.categories}. ${t.updateDate}.`),
      ].join(' '),
    ),
    [
      familyTree.father.name, familyTree.father.detail, familyTree.mother.name,
      ...familyTree.children.map((c) => c.name), familyTree.inLaw.name,
    ].join(', '),
    greenstedCredit,
  ]
  return parts.join('\n\n').replace(/\s+/g, ' ').trim()
}

export function buildManifest(now = new Date()): ContentManifest {
  const generatedAt = now.toISOString()
  const homepageText = [
    'Essex Family Research — History, sharpened by research.',
    'Parish maps, wills and stories from centuries of Essex life. Yours to explore.',
    'An archive built by researchers. Essex Family Research brings together parish maps, wills, learning guides and unsolved mysteries, so every family story can be traced back to the records that prove it.',
    'Learning guides that turn records into understanding. Mysteries: unsolved stories from the archive, waiting for a researcher.',
  ].join('\n\n')
  const items: ManifestItem[] = [
    {
      sourceProject: 'static-page', sourceType: 'homepage', sourceId: 'homepage', slug: '',
      canonicalUrl: 'https://essexfr.org/',
      title: 'Essex Family Research — History, sharpened by research.',
      excerpt: homepageText.slice(0, 320), plainText: homepageText,
      publishedAt: null, updatedAt: generatedAt, contentHash: hash(homepageText),
      status: 'published', topics: ['essex', 'genealogy', 'parish maps', 'wills'], citations: [],
    },
    ...articles.map((a): ManifestItem => {
      const plainText = articleToPlainText(a)
      return {
        sourceProject: 'static-page', sourceType: 'learning-article',
        sourceId: `learning:${a.slug}`, slug: a.slug,
        canonicalUrl: canonicalUrl(a.slug),
        title: a.title, excerpt: articleExcerpt(a), plainText,
        publishedAt: a.publishedAt, updatedAt: generatedAt,
        contentHash: hash(plainText), status: 'published',
        topics: [a.categoryLabel, ...(a.label ? [a.label] : []), ...a.keywords],
        citations: [
          ...(a.citations ?? []).map((c) => ({ id: c.id, title: c.title, url: c.url ?? null })),
          ...(a.references ?? []).map((r, i) => ({ id: `reference-${i + 1}`, title: r.label, url: r.url ?? null })),
        ],
      }
    }),
  ]
  const mText = mysteriesPlainText()
  items.push({
    sourceProject: 'static-page', sourceType: 'mysteries', sourceId: 'mysteries', slug: 'mysteries',
    canonicalUrl: 'https://essexfr.org/mysteries/',
    title: 'Mysteries — Essex Family Research',
    excerpt: mText.slice(0, 320), plainText: mText,
    publishedAt: null, updatedAt: generatedAt, contentHash: hash(mText),
    status: 'published',
    topics: ['wood family', 'mysteries', 'little black book', 'nonconformity', 'essex'],
    citations: [],
  })
  return { schemaVersion: 1, generatedAt, sourceProject: 'static-page', items }
}
