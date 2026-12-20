// Import Learning catalog + Mysteries defaults from the genealogy website repo
// (read-only) into this repo as committed JSON. Astro is the source of truth
// after import; re-run only to refresh from the old catalog before cutover.
//
// Usage: node scripts/import-learning.mjs /path/to/genealogy-website-v1.0
// Also writes resized WebP variants to /tmp/learning-images for R2 upload:
//   media/staging/astro-public/learning/<name>-960.webp / -480.webp
import { cpSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { basename, join } from 'node:path'

const OLD = process.argv[2]
if (!OLD) { console.error('usage: node scripts/import-learning.mjs <old-repo>'); process.exit(1) }
const sharp = (await import(join(OLD, 'node_modules/sharp/dist/index.mjs'))).default

const R2 = 'https://public-media.essexfr.org/media/staging/astro-public/learning'
const IMG_OUT = '/tmp/learning-images'
mkdirSync(IMG_OUT, { recursive: true })
mkdirSync('src/data/learning', { recursive: true })

// Stage catalog TS so Node type-stripping can import it (extensionless
// relative imports in the old repo do not resolve under plain Node ESM).
const stage = '/tmp/learning-import'
mkdirSync(join(stage, 'articles'), { recursive: true })
const catalog = join(OLD, 'src/features/learning/catalog')
for (const f of ['routes.ts', 'types.ts']) cpSync(join(catalog, f), join(stage, f))
const articleFiles = {
  catholicHistory: 'catholicHistoryArticle', catholicParishes: 'catholicParishesArticle',
  churchAttendance: 'churchAttendanceArticle', dissentingVoices: 'dissentingVoicesArticle',
  exploreNonconformity: 'exploreNonconformityArticle', petreFamily: 'petreFamilyArticle',
  protestantParishes: 'protestantParishesArticle', protestantTradition: 'protestantTraditionArticle',
  wiffenHonorableMention: 'wiffenHonorableMentionArticle', wiffenNameHistory: 'wiffenNameHistoryArticle',
  wiffenSurnameGeography: 'wiffenSurnameGeographyArticle', woodHonorableMention: 'woodHonorableMentionArticle',
  woodNameHistory: 'woodNameHistoryArticle', woodSurnameGeography: 'woodSurnameGeographyArticle',
}
for (const f of Object.keys(articleFiles)) {
  const src = readFileSync(join(catalog, 'articles', `${f}.ts`), 'utf8')
    .replaceAll("'../types'", "'../types.ts'").replaceAll("'../routes'", "'../routes.ts'")
  writeFileSync(join(stage, 'articles', `${f}.ts`), src)
}
const articles = []
for (const [f, exp] of Object.entries(articleFiles)) {
  articles.push((await import(join(stage, 'articles', `${f}.ts`)))[exp])
}

// Old URL per article, from the old section routes.
const sectionPath = {
  'Library of Nonconformity': '/learning-library-of-nonconformity',
  'Research Strategies': '/learning-research-strategies',
  Surnames: '/learning-surnames',
}
for (const a of articles) a.oldPath = `${sectionPath[a.categoryLabel]}/${a.slug}`

// Acts of Parliament: the full article is a Payload CMS post
// (/posts/acts-of-parliament) unreachable behind Cloudflare Access. Assemble
// the page only from material that exists in the old repo: the catalog entry
// (catalog/index.ts), paragraphs quoted from sibling catalog articles, and
// the portrait images in public/acts-of-parliament + public/nonconformity.
// Nothing here is newly written history; see sourceNote on the article.
const acts = {
  slug: 'acts-of-parliament',
  title: 'Acts of Parliament',
  description:
    'The Acts of Supremacy and Uniformity established Anglicanism as the state religion. Prior to these Acts, England was a Catholic nation.',
  categoryLabel: 'Library of Nonconformity',
  publishedAt: null,
  order: 0,
  keywords: ['acts of parliament', 'supremacy', 'uniformity', 'reformation', 'anglican', 'essex'],
  oldPath: '/posts/acts-of-parliament',
  sourceNote:
    'Editorial note: the full Acts of Parliament article currently lives in the Payload CMS and could not be exported for this preview. This page is assembled only from the existing catalog entry, passages quoted from the sibling Learning articles linked below, and the portraits already in the site archive. It will be replaced by the full CMS text before cutover.',
  heroImage: {
    src: '/nonconformity/acts-of-parliament-henry-viii.webp',
    alt: 'Portrait of King Henry VIII',
    title: 'King Henry VIII',
  },
  blocks: [
    { type: 'paragraph', variant: 'lede', text: 'The Acts of Supremacy and Uniformity established Anglicanism as the state religion. Prior to these Acts, England was a Catholic nation.' },
    { type: 'heading', id: 'act-of-supremacy', level: 2, text: 'The Act of Supremacy, 1534' },
    { type: 'paragraph', text: 'Prior to the Act of Supremacy in 1534, England was a Catholic nation. The Act, passed under [Henry VIII](https://en.wikipedia.org/wiki/Henry_VIII), established the Church of England as the state church and rejected papal authority, initiating a significant break with Roman Catholicism. In this respect, the Church of England can be considered Protestant; however, it retained many liturgical and hierarchical elements of Catholic tradition. A more precise characterization might describe the Church of England as a _reformed Catholicism,_ shaped by both royal authority and the _Book of Common Prayer_.' },
    { type: 'paragraph', text: 'Quoted from [Explore Nonconformity in Essex](/learning/explore-nonconformity-in-essex/).' },
    { type: 'figurePair', images: [
      { src: '/acts-of-parliament/king-henry-viii.webp', alt: 'Portrait of King Henry VIII', title: 'King Henry VIII' },
      { src: '/acts-of-parliament/queen-elizabeth-i.webp', alt: 'Portrait of Queen Elizabeth I', title: 'Queen Elizabeth I' },
    ] },
    { type: 'heading', id: 'acts-of-uniformity', level: 2, text: 'The Acts of Uniformity, 1559 and 1662' },
    { type: 'paragraph', text: 'In Essex, specifically, there were three periods of intensified persecution. From the [Act of Uniformity](https://www.parliament.uk/about/living-heritage/transformingsociety/private-lives/religion/collections/common-prayer/act-of-uniformity-1559/) in 1559 until 1605, Catholics were martyred. During the 15 years after 1620, Quarter Session records show that authorities were zealous to fine and intimidate those failing to attend the Anglican church. Between the English Civil Wars (1642–1651) and the last Jacobite rebellion, relations between Essex and Catholics smouldered. Local examples are described in [Catholic Parishes of Essex](/learning/catholic-parishes/).' },
    { type: 'paragraph', text: 'Quoted from [Catholic History in Essex](/learning/catholic-history/).' },
    { type: 'paragraph', text: 'The 1662 [Act of Uniformity](https://en.wikipedia.org/wiki/Act_of_Uniformity_1662) ejected two thousand ministers from the Church of England. Many of these priests were Independents as they objected to how the Anglican church exercised its authority. Following the Act of Uniformity, ejected clergy were often licensed as Independent ministers (and sometimes as Presbyterian ministers).' },
    { type: 'paragraph', text: 'Quoted from [Protestant Parishes of Essex](/learning/protestant-parishes/).' },
    { type: 'figurePair', images: [
      { src: '/acts-of-parliament/george-fox.webp', alt: 'Portrait of George Fox', title: 'George Fox' },
      { src: '/acts-of-parliament/bonnie-prince-charlie.webp', alt: 'Portrait of Bonnie Prince Charlie', title: 'Bonnie Prince Charlie' },
    ] },
    { type: 'cardGrid', title: 'Continue in the Library of Nonconformity', cards: [
      { title: 'Explore Nonconformity in Essex', text: 'Why religious affiliation is an overlooked research tool for Essex Wood families, and how dissent was labelled, legislated, and lived in the county.', href: '/learning/explore-nonconformity-in-essex/' },
      { title: 'Catholic History in Essex', text: 'Religious conflict, marriage law, records, and the Petre family: how Catholicism persisted in Essex from the Reformation to emancipation.', href: '/learning/catholic-history/' },
      { title: 'Protestant Tradition in Essex', text: 'Read the Protestant tradition in Essex.', href: '/learning/protestant-tradition/' },
    ] },
  ],
  references: [
    { label: 'Act of Uniformity 1559 — UK Parliament Living Heritage', url: 'https://www.parliament.uk/about/living-heritage/transformingsociety/private-lives/religion/collections/common-prayer/act-of-uniformity-1559/' },
    { label: 'Acts of Supremacy — Wikipedia', url: 'https://en.wikipedia.org/wiki/Acts_of_Supremacy' },
    { label: 'Act of Uniformity 1662 — Wikipedia', url: 'https://en.wikipedia.org/wiki/Act_of_Uniformity_1662' },
  ],
}
articles.push(acts)

// Internal-link rewrite: old article paths -> /learning/<slug>/, other
// site-internal paths -> absolute production URLs, external untouched.
const linkMap = new Map(articles.map((a) => [a.oldPath, `/learning/${a.slug}/`]))
function rewriteLinks(text) {
  return text.replace(/\]\((\/[^)\s]+)\)/g, (m, url) => {
    const [path, hash] = url.split('#')
    if (linkMap.has(path)) return `](${linkMap.get(path)}${hash ? `#${hash}` : ''})`
    return `](https://essexfr.org${url})`
  })
}

// Images: resize to 960w (main) + 480w (small) WebP, point data at R2.
const imageCache = new Map()
async function processImage(img) {
  if (!img?.src?.startsWith('/')) return img
  if (!imageCache.has(img.src)) {
    const file = join(OLD, 'public', img.src)
    if (!existsSync(file)) throw new Error(`missing image ${img.src}`)
    const name = basename(img.src).replace(/\.[^.]+$/, '')
    const meta = await sharp(file).metadata()
    // Size by role to keep R2 upload batches (base64 via Cloudflare execute,
    // ~110KB/call) manageable: heroes 960+480, large figures 880, rest 800/orig.
    const isHero = img.__hero === true
    const detailed = /map|table|gazetteer|chart|tithe/.test(name)
    const widths = isHero ? [480, 960] : [detailed ? 960 : Math.min(720, meta.width)]
    const variants = []
    for (const w of widths) {
      const out = `${name}-${w}.webp`
      // Cap file size: R2 upload goes through Cloudflare execute base64
      // args (~110KB/call), so a single variant must stay under ~78KB.
      let quality = w >= 960 ? 62 : w >= 720 ? 55 : 58
      let width = Math.min(w, meta.width)
      let info
      for (;;) {
        info = await sharp(file).resize({ width }).webp({ quality }).toFile(join(IMG_OUT, out))
        if (info.size <= 78_000) break
        if (quality > 42) quality -= 7
        else width = Math.round(width * 0.88)
      }
      variants.push({ w: info.width, h: info.height, url: `${R2}/${out}`, file: out, size: info.size })
    }
    imageCache.set(img.src, variants)
  }
  const variants = imageCache.get(img.src)
  const main = variants[variants.length - 1]
  const { __hero, ...rest } = img
  return {
    ...rest,
    src: main.url,
    srcset: variants.map((v) => `${v.url} ${v.w}w`).join(', '),
    width: main.w, height: main.h,
  }
}
async function walk(o) {
  if (!o || typeof o !== 'object') return o
  if (typeof o.src === 'string' && o.src.startsWith('/') && 'alt' in o) return processImage(o)
  for (const k of Object.keys(o)) {
    if (typeof o[k] === 'string' && (k === 'text' || k === 'intro')) o[k] = rewriteLinks(o[k])
    else o[k] = await walk(o[k])
  }
  return o
}
for (const a of articles) { if (a.heroImage) a.heroImage.__hero = true; await walk(a); if (a.heroImage) delete a.heroImage.__hero }

const sectionOrder = ['Library of Nonconformity', 'Research Strategies', 'Surnames']
articles.sort((x, y) =>
  sectionOrder.indexOf(x.categoryLabel) - sectionOrder.indexOf(y.categoryLabel) ||
  // Old library order: Explore leads, Acts follows, then catalog order.
  (x.slug === 'explore-nonconformity-in-essex' ? -2 : x.slug === 'acts-of-parliament' ? -1 : x.order) -
  (y.slug === 'explore-nonconformity-in-essex' ? -2 : y.slug === 'acts-of-parliament' ? -1 : y.order))

writeFileSync('src/data/learning/articles.json', JSON.stringify(articles, null, 1) + '\n')

// Curated term/place popover previews for links inside articles.
cpSync(join(catalog, 'contextLinks.ts'), join(stage, 'contextLinks.ts'))
const contextLinks = (await import(join(stage, 'contextLinks.ts'))).CATALOG_CONTEXT_LINKS
writeFileSync('src/data/learning/context-links.json', JSON.stringify(contextLinks, null, 1) + '\n')
console.log(`contextLinks=${Object.keys(contextLinks).length}`)

const myst = (await import(join(OLD, 'src/app/(frontend)/mysteries/_data.ts'))).mysteriesPageDefaults
writeFileSync('src/data/mysteries.json', JSON.stringify(myst, null, 1) + '\n')

const files = [...imageCache.values()].flat()
console.log(`articles=${articles.length} uniqueImages=${imageCache.size} variantFiles=${files.length} totalKB=${Math.round(files.reduce((s, f) => s + f.size, 0) / 1024)}`)
writeFileSync(join(IMG_OUT, 'manifest.json'), JSON.stringify(files, null, 1))
