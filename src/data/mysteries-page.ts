// Mysteries page content — approved mockup v43 (Michael, 2026-12-23).
// Every string here is verbatim mockup v43 content: nothing invented,
// paraphrased or inferred. Mary Ann has no surname (the mockup gives none).
// Images are the EXACT approved mockup v43 assets, extracted from its base64
// data URIs into r2-assets/astro-public/mysteries/ (see
// docs/r2-upload-manifest.json for sha256/bytes/licence/attribution per file).
// Their `src` values are the future R2 URLs under media/astro-public/mysteries/
// — these return 404 on the live CDN until .github/workflows/r2-upload.yml
// runs on the merge to main (agents make no direct R2 writes). All nine
// approved images are shown, including the Wives fashion plate and the Ring
// Project card photograph (task mysteries-images-fix-2026-12-23): where the
// mockup states no licence/credit — Wives ("Source: to be verified") and the
// Ring Project card (none at all) — the popover text stays verbatim and the
// manifest says so honestly instead of inventing a credit.

export type TermDef = {
  /** visible term text — placed at its first occurrence only */
  term: string
  kicker: 'Term' | 'Place'
  title: string
  desc: string
  /** popover thumbnail URL (optional; must be a real hosted/R2 URL) */
  img?: string
}

export type Seg = string | TermDef

export interface FigureDef {
  alt: string
  /** popover title — also the title-only caption on the image */
  title: string
  /** popover description */
  desc: string
  /** exact popover source line incl. its "Source:" / "Photo:" prefix */
  source: string
  /** real hosted/R2 image URL — every v43 figure carries one */
  src: string
  objectPosition?: string
}

export const HERO_IMAGE = 'https://public-media.essexfr.org/media/astro-public/home/mysteries-hero.webp'

// Approved mockup v43 images extracted from its base64 data URIs (exact
// assets, nothing substituted). Committed under r2-assets/astro-public/
// mysteries/ with manifest entries in docs/r2-upload-manifest.json; these
// future R2 URLs 404 until r2-upload.yml runs on the merge to main.
export const GREENSTED_IMAGE = 'https://public-media.essexfr.org/media/astro-public/mysteries/greensted-st-andrew-church.webp'
export const RING_PROJECT_IMAGE = 'https://public-media.essexfr.org/media/astro-public/mysteries/thorndon-hall-ring-project.webp'
export const WM_WOOD_IMAGE = 'https://public-media.essexfr.org/media/astro-public/mysteries/wm-wood-portrait.webp'
export const CENSUS_1851_IMAGE = 'https://public-media.essexfr.org/media/astro-public/mysteries/census-1851-heybridge.webp'
export const MILLAR_FAMILY_IMAGE = 'https://public-media.essexfr.org/media/astro-public/mysteries/millar-family-group.webp'
export const MOUNTNESSING_IMAGE = 'https://public-media.essexfr.org/media/astro-public/mysteries/mountnessing-st-giles.webp'
export const BUTTSBURY_IMAGE = 'https://public-media.essexfr.org/media/astro-public/mysteries/buttsbury-st-mary-church.webp'
export const WIVES_IMAGE = 'https://public-media.essexfr.org/media/astro-public/mysteries/wives-victorian-walking-dress.webp'
export const HUTTON_IMAGE = 'https://public-media.essexfr.org/media/astro-public/mysteries/hutton-all-saints-church.webp'

export const heroTitle = 'Mysteries'

export const breadcrumb = [
  { label: 'Home', href: '/' },
  { label: 'Mysteries' },
]

export const heroIntro: Seg[] = [
  'When ',
  {
    term: 'vital records',
    kicker: 'Term',
    title: 'Vital records',
    desc: 'The official records of birth, marriage and death — in this period, mainly parish register entries. When they are missing, identity must be rebuilt from other clues.',
  },
  ' are missing, identity and relationships may still be inferred from ',
  {
    term: 'circumstantial evidence',
    kicker: 'Term',
    title: 'Circumstantial evidence',
    desc: 'Indirect clues — neighbours, witnesses, trades, timing, naming patterns — that together point to a conclusion no single record states outright.',
  },
  ' — clues that must be assessed and tested, not merely collected. Our Mystery Reports present that evidence, and our best-supported conclusions, case by case.',
]

export const heroFigure: FigureDef = {
  alt: 'Mysteries',
  title: 'Mysteries',
  desc: '',
  source: '',
  src: HERO_IMAGE,
}

export const tocLinks = [
  { href: '#reports', label: 'Mystery Reports explained' },
  { href: '#districts', label: 'Core Districts explained' },
  { href: '#reference', label: 'Reference Tree explained' },
  { href: '#downloads', label: 'Downloads explained' },
]

export const districtsHeading = 'Districts Where Most Wood Families Lived'
export const chartTitle = 'Districts where Wood families resided'
export const chartLegend = ['Core districts', 'Other districts']
export const chartSummary =
  'Column chart: Billericay 19, Chelmsford 19, Maldon 17, Ongar 16, and 17 further districts with 11 or fewer parishes'
export const MAX_DISTRICT_VALUE = 19

export interface DistrictDef {
  name: string
  value: number
  core: boolean
  /** exact bar height percentage from mockup v43 */
  heightPct: number
}

export const districts: DistrictDef[] = [
  { name: 'Billericay', value: 19, core: true, heightPct: 100 },
  { name: 'Chelmsford', value: 19, core: true, heightPct: 100 },
  { name: 'Maldon', value: 17, core: true, heightPct: 89 },
  { name: 'Ongar', value: 16, core: true, heightPct: 84 },
  { name: "Bishop's Stortford", value: 11, core: false, heightPct: 58 },
  { name: 'Dunmow', value: 11, core: false, heightPct: 58 },
  { name: 'Orsett', value: 11, core: false, heightPct: 58 },
  { name: 'Romford', value: 8, core: false, heightPct: 42 },
  { name: 'Witham', value: 8, core: false, heightPct: 42 },
  { name: 'Epping', value: 6, core: false, heightPct: 32 },
  { name: 'West Ham', value: 6, core: false, heightPct: 32 },
  { name: 'Rochford', value: 5, core: false, heightPct: 26 },
  { name: 'Halstead', value: 4, core: false, heightPct: 21 },
  { name: 'Braintree', value: 3, core: false, heightPct: 16 },
  { name: 'Lexden', value: 3, core: false, heightPct: 16 },
  { name: 'Saffron Walden', value: 3, core: false, heightPct: 16 },
  { name: 'Tendring', value: 3, core: false, heightPct: 16 },
  { name: 'Sudbury', value: 2, core: false, heightPct: 11 },
  { name: 'Colchester', value: 1, core: false, heightPct: 5 },
  { name: 'Edmonton', value: 1, core: false, heightPct: 5 },
  { name: 'Risbridge', value: 1, core: false, heightPct: 5 },
]

export const districtsParagraph: Seg[] = [
  'The ',
  {
    term: 'Essex Record Office',
    kicker: 'Place',
    title: 'Essex Record Office',
    desc: 'The county archive in Chelmsford holding Essex parish registers, wills and land records — the first port of call for pre-1852 family research.',
  },
  ' holds registers for more than 400 ',
  {
    term: 'parishes',
    kicker: 'Term',
    title: 'Parish',
    desc: 'The local church district that kept registers of baptisms, marriages and burials. Before civil registration, the parish is the unit of family research.',
  },
  ', including areas once on the county border. At least 160 parishes show clusters of Wood-surname records before 1800, drawn from pre-1800 marriages, pre-1800 wills and parishes still under investigation, spread across 21 ',
  {
    term: 'registration districts',
    kicker: 'Term',
    title: 'Registration district',
    desc: 'A group of parishes used for civil registration from 1837. District names here follow the historic registration geography.',
  },
  '. Our initial focus is the central four: ',
  {
    term: 'Billericay',
    kicker: 'Place',
    title: 'Billericay',
    desc: 'Historic market town in central Essex and one of the four core districts, with 19 parishes recording Wood families.',
  },
  ', ',
  {
    term: 'Chelmsford',
    kicker: 'Place',
    title: 'Chelmsford',
    desc: 'County town of Essex, home of the Essex Record Office. Its district ties Billericay with 19 Wood parishes.',
  },
  ', ',
  {
    term: 'Maldon',
    kicker: 'Place',
    title: 'Maldon',
    desc: 'Ancient port town on the Blackwater estuary. The Maldon district holds 17 parishes with Wood families — including Heybridge Basin.',
  },
  ' and ',
  {
    term: 'Ongar',
    kicker: 'Place',
    title: 'Ongar',
    desc: 'Chipping Ongar and its surrounding parishes form the fourth core district, with 16 Wood parishes.',
  },
  '.',
]

export const parishToolsHeading = 'Parish Research Tools'

export interface ToolCardDef {
  eyebrow: string
  title: string
  desc: string
  cta: string
  href: string
  alt: string
  /** real hosted/R2 image URL (both v43 cards carry one) */
  src: string
  /** img title attribute (Greensted credit) when the mockup carries one */
  imgTitle?: string
}

export const toolCards: ToolCardDef[] = [
  {
    eyebrow: '71 parishes',
    title: 'Core Parishes',
    desc: 'Most Wood families lived in 71 parishes across the four core districts of central Essex.',
    cta: 'Explore Core Parishes ›',
    href: 'https://woodsurnameofessex.com/core-parishes/',
    alt: "St Andrew's Church, Greensted, Ongar, Essex",
    src: GREENSTED_IMAGE,
    imgTitle: "Photo: St Andrew's, Greensted, Ongar — Acabashi, CC BY-SA 4.0, via Wikimedia Commons",
  },
  {
    eyebrow: 'Thorndon Hall',
    title: 'Ring Project',
    desc: 'The proximity and social ties of each parish to Thorndon Hall, seat of Lord Petre.',
    cta: 'Explore the Ring Project ›',
    href: 'https://woodsurnameofessex.com/ring-project/',
    alt: 'Thorndon Hall, the Palladian seat of Lord Petre, seen across its park in Ingrave, Essex',
    src: RING_PROJECT_IMAGE,
  },
]

export const referenceHeading = 'Reference Family Tree'
export const referenceParagraphs = [
  'The Wood family of Hutton and Ingrave was large, with cousins in all four of the core Districts in the heart of Essex. As such, its tree is a useful launching pad to sort out the unrelated Wood families living in the same parishes. Knowing the structure of one family tree from 1800 back to 1600 simplifies the task of placing individuals who do not belong in the tree into alternate family groups. The identification of Wood branches living in the core Districts will go a long ways to clarify relationships in the the rest of Essex.',
  'The Thumbnails and Foundation Reports, which are FREE and available to all, introduce the Wood family of Ingrave. The Thumbnails are one or two page summaries that profile the Wood family of Ingrave. The Foundation reports dig deeper providing additional evidence and context.',
]
export const deepDive = {
  kicker: 'Deep Dive Reports',
  text: 'The Deep Dive reports evaluate evidence and solve riddles. Only Research Partners have access to these report. Become a Research Partner by signing up.',
  btnLabel: 'Become a Research Partner',
  btnHref: 'https://essexfr.org/account',
}

export const referencePortrait: FigureDef = {
  alt: 'Portrait of Wm Wood at age 45, born 1837',
  title: 'Wm Wood, age 45',
  desc: 'Born 1837, a descendant of the Woods of Hutton and Ingrave.',
  source: 'Source: Wood Surname of Essex',
  src: WM_WOOD_IMAGE,
}

export const reportsHeading = 'Reports about the Wood family of Hutton'

export const reportChips = [
  { label: 'Thumbnails', href: '#thumbnails' },
  { label: 'First Looks', href: '#first-looks' },
  { label: 'Children of 1777', href: '#children' },
  { label: 'In-Laws', href: '#inlaws' },
  { label: 'Wives', href: '#wives' },
  { label: 'Woods of Hutton', href: '#hutton' },
]

export interface FamilyTreeDef {
  father: { name: string; detail: string; sex: 'male' | 'female' }
  mother: { name: string; detail: string; sex: 'male' | 'female' }
  children: { name: string; sex: 'male' | 'female' }[]
  inLaw: { name: string; label: string; sex: 'male' | 'female' }
}

export const familyTree: FamilyTreeDef = {
  father: { name: 'William Wood', detail: '1777', sex: 'male' },
  mother: { name: 'Lucy Robeson', detail: 'Wife', sex: 'female' },
  children: [
    { name: 'Susannah', sex: 'female' },
    { name: 'Joseph', sex: 'male' },
    { name: 'Mary Ann', sex: 'female' },
    { name: 'Lucy', sex: 'female' },
    { name: 'Frances', sex: 'female' },
    { name: 'Eliza', sex: 'female' },
  ],
  inLaw: { name: 'James May Gigney', label: 'Son-in-law', sex: 'male' },
}
export const familyTreeLabel =
  'Family tree: William Wood and Lucy Robeson, their children Susannah, Joseph, Mary Ann, Lucy, Frances and Eliza, and son-in-law James May Gigney'

export interface ReportBlockDef {
  id: string
  title: string
  /** pure HTML/CSS/SVG family tree instead of a photo figure */
  tree?: boolean
  figure?: FigureDef
  figureClass?: string
  paragraphs: Seg[]
  includesLead: string
  includesItems: string[]
  includesTail: string
  tableRows: { title: string; categories: string; updateDate: string; href: string }[]
}

export const reportBlocks: ReportBlockDef[] = [
  {
    id: 'thumbnails',
    title: 'Thumbnails',
    tree: true,
    paragraphs: [
      'One- and two-page sketches introducing the Ingrave and Hutton family — parents, grandparents, siblings, spouses and children.',
    ],
    includesLead: 'Includes:',
    includesItems: ['Direct Line', 'Spouses', 'Places', 'Ingrave'],
    includesTail: 'Download now.',
    tableRows: [
      {
        title: 'Direct Line',
        categories: 'Thumbnails',
        updateDate: '2023-06-06',
        href: 'https://woodsurnameofessex.com/download/direct-line/',
      },
    ],
  },
  {
    id: 'first-looks',
    title: 'First Looks',
    figure: {
      alt: '1851 census excerpt for William Wood, born 1811, with seven children and two servants',
      title: '1851 census, Heybridge',
      desc: 'William Wood (b. 1811) with seven children and two servants — a household that anchors several reports.',
      source: 'Source: 1851 census via Wood Surname of Essex',
      src: CENSUS_1851_IMAGE,
    },
    figureClass: 'm-fig-small',
    paragraphs: [
      'Barnaby Wood (born 1748) was a ',
      {
        term: 'victualler',
        kicker: 'Term',
        title: 'Victualler',
        desc: 'A licensed seller of food and drink — in practice, an innkeeper or publican. The trade runs through the Ingrave Woods and their in-laws.',
      },
      ', brewer and landlord; the family moved to Ingrave in 1780, and his descendants became victuallers, ',
      {
        term: 'blacksmiths',
        kicker: 'Term',
        title: 'Blacksmith',
        desc: 'A smith working iron — shoeing horses and making tools. William Wood (1777) combined the trade with butchery.',
      },
      ' and butchers.',
    ],
    includesLead: 'Includes:',
    includesItems: [
      'William 1811',
      'William 1777',
      'Introduction to the Children of William 1777',
      'Barnaby Wood',
    ],
    includesTail: 'Register to download.',
    tableRows: [
      { title: 'William Wood (1811)', categories: 'First Looks', updateDate: '2023-06-03', href: '#' },
    ],
  },
  {
    id: 'children',
    title: 'Children of 1777',
    figure: {
      alt: 'Family Group, a portrait by James Millar, 1774–1780',
      title: 'Family Group, 1774–1780',
      desc: 'A period portrait by James Millar — the world William’s children were born into. Not a portrait of the Wood family.',
      source: 'Source: Yale Center for British Art, public domain',
      src: MILLAR_FAMILY_IMAGE,
    },
    figureClass: 'm-fig-narrow',
    paragraphs: [
      'William Wood’s (1777) children were born in London, ',
      {
        term: 'Mountnessing',
        kicker: 'Place',
        title: 'Mountnessing',
        desc: 'Parish between Ingrave and Chelmsford. Joseph Wood and Ann Nash met in service here; William’s children were born here too.',
        img: MOUNTNESSING_IMAGE,
      },
      ', ',
      {
        term: 'Heybridge Basin',
        kicker: 'Place',
        title: 'Heybridge Basin',
        desc: 'Canal basin and port settlement near Maldon, where William Wood (1777) later worked and children were born.',
      },
      ' and ',
      {
        term: 'Latchingdon',
        kicker: 'Place',
        title: 'Latchingdon',
        desc: 'Village in the Maldon district, one of the parishes where William’s children were born.',
      },
      '. They later married, had children, and some emigrated.',
    ],
    includesLead: 'Includes Deep Dives:',
    includesItems: ['Susannah', 'Joseph', 'Mary Ann', 'Lucy', 'Frances', 'Eliza', 'Unmarried Children'],
    includesTail: 'Register to download.',
    tableRows: [
      { title: 'Susannah Wood', categories: 'Children of 1777', updateDate: '2023-06-06', href: '#' },
    ],
  },
  {
    id: 'inlaws',
    title: 'In-Laws',
    figure: {
      alt: 'St Mary’s Church, Buttsbury, once the centre of a thriving village',
      title: 'St Mary’s Church, Buttsbury',
      desc: 'Once the centre of a thriving village in the ring around Thorndon Hall.',
      source: 'Photo: Martin Tipper, CC BY-SA 2.0, via Geograph',
      src: BUTTSBURY_IMAGE,
    },
    figureClass: 'm-fig-wide',
    paragraphs: [
      'The Ingrave Woods worked as victuallers, blacksmiths and butchers, and many sons and sons-in-law joined those same trades.',
    ],
    includesLead: 'Includes:',
    includesItems: ['Mary Ann Wiffen', 'James May Gigney', 'Elizabeth Gentry'],
    includesTail: 'Register to download.',
    tableRows: [
      { title: 'Mary Ann Wiffen', categories: 'In-Laws', updateDate: '2023-06-03', href: '#' },
    ],
  },
  {
    id: 'wives',
    title: 'Wives',
    figure: {
      // The exact approved mockup v43 fashion plate, extracted and hosted like
      // every other v43 asset. Mockup v43 states NO licence or rights for it
      // ("Source: to be verified"), so the popover text stays verbatim and the
      // manifest records the licence honestly rather than inventing one.
      alt: 'Engraving of two women in Victorian walking dress',
      title: 'Victorian walking dress',
      desc: 'Period fashion plate. A verified public-domain scan will replace this at implementation.',
      source: 'Source: to be verified',
      src: WIVES_IMAGE,
      objectPosition: 'center 14%',
    },
    figureClass: 'm-fig-wide',
    paragraphs: [
      'Researchers dispute the identities — and even the spellings — of William’s and Barnaby’s wives. These reports examine the evidence and propose identities.',
    ],
    includesLead: 'Includes:',
    includesItems: ['Elizabeth Wager', 'Lucy Robeson', 'Martha Gotts', 'Susannah the Widow'],
    includesTail: 'Register to download.',
    tableRows: [
      { title: 'William Wood (1811)', categories: 'First Looks', updateDate: '2023-06-03', href: '#' },
    ],
  },
  {
    id: 'hutton',
    title: 'Woods of Hutton',
    figure: {
      alt: 'All Saints’ Church, Hutton, behind its churchyard gate',
      title: 'All Saints’ Church, Hutton',
      desc: 'The parish church of the reference family for six generations.',
      source: 'Photo: Robin Lucas, CC BY-SA 2.0, via Geograph',
      src: HUTTON_IMAGE,
    },
    figureClass: 'm-fig-wide',
    paragraphs: [
      'The Hutton family is traced back to 1600. Joseph Wood and Ann Nash met while working in the hall, and later married.',
    ],
    includesLead: 'Includes:',
    includesItems: ['Children of Barnaby', 'The Hutton Years (1650–1720)', 'Joseph and Ann'],
    includesTail: 'Register to download.',
    tableRows: [
      { title: 'William Wood (1811)', categories: 'First Looks', updateDate: '2023-06-03', href: '#' },
    ],
  },
]

export const downloadTableHead = ['Title', 'Categories', 'Update Date', 'Download']
export const downloadLabel = 'Download'

/** Greensted credit small print — exact mockup v43 line (page body end,
 *  not in the site footer: Michael 2026-12-23 correction). */
export const greenstedCredit =
  "Image credits: St Andrew's, Greensted, Ongar — Acabashi, CC BY-SA 4.0, via Wikimedia Commons."

export const sectionBackgrounds = {
  hero: '#fbfbfd',
  districts: '#e9ebef',
  parish: '#f4f0e9',
  reference: '#e8e3df',
  reports: '#f0f1f3',
} as const
