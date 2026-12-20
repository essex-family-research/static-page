// Aggregate homepage data. Wave 2 renders from this fixture-shaped object;
// Wave 3 swaps in the Hetzner aggregate API (same schemaVersion 1 contract,
// see docs/wave0/homepage-aggregate.schema.json). Empty arrays / null hide
// their sections gracefully. Sample entries are placeholders until live data.
export interface ViewedItem { id: string; title: string; url: string; viewCount30d: number; blurb?: string }
export interface WeeklyPick { id: string; title: string; url: string; blurb: string }
export interface BlogTopic { id: string; title: string; url: string; commentCount7d: number; blurb: string }
export interface ActiveMember { id: string; name: string; url: string; activity: string; blurb: string }
export interface HomepageAggregate {
  schemaVersion: 1
  generatedAt: string
  stale: boolean
  mostViewedMaps: ViewedItem[]
  mostViewedWills: ViewedItem[]
  mapOfWeek: WeeklyPick | null
  willOfWeek: WeeklyPick | null
  popularBlogTopic: BlogTopic | null
  risingBlogTopics: BlogTopic[]
  activeMembers: ActiveMember[]
}

export const homepageData: HomepageAggregate = {
  schemaVersion: 1,
  generatedAt: '2026-12-19T00:00:00Z',
  stale: false,
  mostViewedMaps: [
    { id: 'm1', title: 'Parish boundary maps', url: 'https://essexfr.org/maps', viewCount30d: 0, blurb: 'Walk the boundaries your ancestors knew, parish by parish.' },
    { id: 'm2', title: 'Historic place finder', url: 'https://essexfr.org/maps', viewCount30d: 0, blurb: 'Find the villages, hamlets and farms behind the records.' },
  ],
  mostViewedWills: [
    { id: 'w1', title: 'Featured wills', url: 'https://essexfr.org/wills', viewCount30d: 0, blurb: 'Voices from the past, in their own words and wishes.' },
  ],
  mapOfWeek: { id: 'mw', title: 'Map of the Week', url: 'https://essexfr.org/maps', blurb: 'One parish, explored in depth. Boundaries, landmarks and the families who lived within them.' },
  willOfWeek: { id: 'ww', title: 'Will of the Week', url: 'https://essexfr.org/wills', blurb: 'One voice from the past, transcribed and explained, with the clues it leaves for descendants.' },
  popularBlogTopic: { id: 'b1', title: 'Most discussed topic', url: 'https://essexfr.org/blog', commentCount7d: 0, blurb: 'Live discussion counts connect here, so the homepage always surfaces the story researchers are talking about now.' },
  risingBlogTopics: [
    { id: 'b2', title: 'Rising topic', url: 'https://essexfr.org/blog', commentCount7d: 0, blurb: 'Second most discussed story, with links into the maps and wills behind it.' },
    { id: 'b3', title: 'Rising topic', url: 'https://essexfr.org/blog', commentCount7d: 0, blurb: 'Third most discussed story, connected through the research knowledge index.' },
  ],
  activeMembers: [
    { id: 'a1', name: 'Member profile', url: 'https://essexfr.org/account', activity: 'Activity this month', blurb: 'Researching surnames and parishes across Essex.' },
    { id: 'a2', name: 'Member profile', url: 'https://essexfr.org/account', activity: 'Activity this month', blurb: 'Transcribing wills and sharing parish findings.' },
    { id: 'a3', name: 'Member profile', url: 'https://essexfr.org/account', activity: 'Activity this month', blurb: 'Solving mysteries with the community.' },
  ],
}

export const emptyHomepageData: HomepageAggregate = {
  schemaVersion: 1, generatedAt: '2026-12-19T00:00:00Z', stale: false,
  mostViewedMaps: [], mostViewedWills: [], mapOfWeek: null, willOfWeek: null,
  popularBlogTopic: null, risingBlogTopics: [], activeMembers: [],
}

const R2 = 'https://public-media.essexfr.org/media/staging/astro-public'
export const img = (name: string) => ({
  src: `${R2}/home/${name}-960.webp`,
  srcset: `${R2}/home/${name}-480.webp 480w, ${R2}/home/${name}-960.webp 960w, ${R2}/home/${name}-1280.webp 1280w`,
})
// Floating hero photo cards, exactly as the approved mockup collage.
export const heroPieces = [
  { cls: 'hero-map', src: `${R2}/home/hero-map.webp`, srcset: `${R2}/home/hero-map-240.webp 240w, ${R2}/home/hero-map-480.webp 480w, ${R2}/home/hero-map.webp 532w`, sizes: '(max-width: 760px) 27vw, (max-width: 1100px) 21vw, 218px', alt: 'Historic Essex map', w: 532, h: 408 },
  { cls: 'hero-church', src: `${R2}/home/hero-church.webp`, srcset: `${R2}/home/hero-church-240.webp 240w, ${R2}/home/hero-church.webp 284w`, sizes: '(max-width: 760px) 17vw, (max-width: 1100px) 11.5vw, 112px', alt: 'Essex church photograph', w: 284, h: 266 },
  { cls: 'hero-will', src: `${R2}/home/hero-will.webp`, srcset: `${R2}/home/hero-will-240.webp 240w, ${R2}/home/hero-will.webp 471w`, sizes: '(max-width: 760px) 24vw, (max-width: 1100px) 17vw, 172px', alt: 'Last will and testament', w: 471, h: 461 },
  { cls: 'hero-photo', src: `${R2}/home/hero-photo.webp`, srcset: `${R2}/home/hero-photo-240.webp 240w, ${R2}/home/hero-photo.webp 320w`, sizes: '(max-width: 760px) 15vw, (max-width: 1100px) 10.5vw, 104px', alt: 'Family photograph', w: 320, h: 354 },
]

export function isHomepageAggregate(x: unknown): x is HomepageAggregate {
  if (!x || typeof x !== 'object') return false
  const d = x as Record<string, unknown>
  return (
    d.schemaVersion === 1 &&
    typeof d.generatedAt === 'string' &&
    typeof d.stale === 'boolean' &&
    Array.isArray(d.mostViewedMaps) &&
    Array.isArray(d.mostViewedWills) &&
    (d.risingBlogTopics === undefined || Array.isArray(d.risingBlogTopics)) &&
    Array.isArray(d.activeMembers) &&
    (d.mapOfWeek === null || typeof d.mapOfWeek === 'object') &&
    (d.willOfWeek === null || typeof d.willOfWeek === 'object') &&
    (d.popularBlogTopic === null || typeof d.popularBlogTopic === 'object')
  )
}

export function visibleSections(d: HomepageAggregate) {
  return {
    mostViewed: d.mostViewedMaps.length + d.mostViewedWills.length > 0,
    weeklyPicks: Boolean(d.mapOfWeek || d.willOfWeek),
    popularTopic: Boolean(d.popularBlogTopic),
    activeMembers: d.activeMembers.length > 0,
  }
}
