import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  homepageData, emptyHomepageData, heroPieces, img,
  isHomepageAggregate, visibleSections,
} from '../../src/data/homepage'

const fixture = (n: string) =>
  JSON.parse(readFileSync(new URL(`../../docs/wave0/fixtures/${n}.json`, import.meta.url), 'utf8'))

describe('aggregate contract', () => {
  it('homepageData matches schemaVersion 1 shape', () => {
    expect(isHomepageAggregate(homepageData)).toBe(true)
  })
  it('wave0 fixtures validate', () => {
    for (const n of ['full', 'empty', 'stale']) expect(isHomepageAggregate(fixture(n)), n).toBe(true)
  })
  it('rejects wrong schemaVersion / malformed payloads', () => {
    expect(isHomepageAggregate({ ...homepageData, schemaVersion: 2 })).toBe(false)
    expect(isHomepageAggregate(null)).toBe(false)
    expect(isHomepageAggregate({ schemaVersion: 1 })).toBe(false)
    expect(isHomepageAggregate('nope')).toBe(false)
  })
  it('all urls are absolute https on essexfr.org', () => {
    const urls = [
      ...homepageData.mostViewedMaps, ...homepageData.mostViewedWills,
      homepageData.mapOfWeek, homepageData.willOfWeek, homepageData.popularBlogTopic,
      ...homepageData.activeMembers,
    ].map((x) => x!.url)
    for (const u of urls) expect(u).toMatch(/^https:\/\/essexfr\.org\//)
  })
})

describe('section visibility', () => {
  it('full data shows dynamic sections', () => {
    const v = visibleSections(homepageData)
    expect(v).toEqual({ mostViewed: true, weeklyPicks: true, popularTopic: true, activeMembers: true })
  })
  it('empty data hides dynamic sections', () => {
    const v = visibleSections(emptyHomepageData)
    expect(v).toEqual({ mostViewed: false, weeklyPicks: false, popularTopic: false, activeMembers: false })
  })
})

describe('hero floating cards (mockup collage)', () => {
  it('4 pieces with R2 webp urls and mockup classes', () => {
    expect(heroPieces).toHaveLength(4)
    expect(heroPieces.map((x) => x.cls)).toEqual(['hero-map', 'hero-church', 'hero-will', 'hero-photo'])
    for (const x of heroPieces) {
      expect(x.src).toMatch(/public-media\.essexfr\.org\/media\/staging\/astro-public\/home\/hero-\w+\.webp$/)
      expect(x.alt.length).toBeGreaterThan(3)
    }
  })
  it('img() builds staging R2 urls', () => {
    expect(img('maps-card').src).toContain('/home/maps-card-960.webp')
  })
})
