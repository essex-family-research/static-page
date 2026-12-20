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
export const heroSlides = [
  { ...img('maps-card'), alt: 'Historic Essex parish map', caption: 'Parish maps' },
  { ...img('library-card'), alt: 'Archive library shelves', caption: 'The learning library' },
  { ...img('mysteries-card'), alt: 'Old documents and clues', caption: 'Unsolved mysteries' },
  { ...img('blog-card'), alt: 'Research notes and stories', caption: 'Stories from the blog' },
]
