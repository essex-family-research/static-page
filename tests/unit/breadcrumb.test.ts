import { describe, it, expect } from 'vitest'
import { eyebrowDuplicatesBreadcrumb, shouldShowEyebrow } from '../../src/lib/breadcrumb'
import { articles, contextPreview, parseInline } from '../../src/data/learning'

describe('breadcrumb / eyebrow dedupe (Michael 2026-12-20)', () => {
  const trail = [{ label: 'Home' }, { label: 'Learning' }, { label: 'Library of Nonconformity' }]
  it('drops eyebrow repeating a breadcrumb word', () => {
    expect(eyebrowDuplicatesBreadcrumb(trail, 'Learning')).toBe(true)
    expect(eyebrowDuplicatesBreadcrumb(trail, 'Library of Nonconformity')).toBe(true)
    expect(eyebrowDuplicatesBreadcrumb([{ label: 'Home' }, { label: 'Blog' }], 'Community Blog')).toBe(true)
    expect(shouldShowEyebrow(trail, 'Learning')).toBe(false)
  })
  it('keeps a non-duplicate eyebrow', () => {
    expect(shouldShowEyebrow([{ label: 'Home' }, { label: 'Mysteries' }], 'Wood Family Genealogy')).toBe(true)
    expect(shouldShowEyebrow([{ label: 'Home' }], 'Essex Family Research')).toBe(true)
    expect(shouldShowEyebrow(trail, undefined)).toBe(false)
    expect(shouldShowEyebrow(trail, '  ')).toBe(false)
  })
})

describe('popover completeness (Michael 2026-12-20)', () => {
  it('every markdown link in every article resolves to a popover preview', () => {
    const missing: string[] = []
    const walk = (segs: ReturnType<typeof parseInline>, slug: string) => {
      for (const s of segs) {
        if (s.type === 'link' && !s.href.startsWith('#') && !contextPreview(s.href, s.text)) missing.push(`${slug}: [${s.text}](${s.href})`)
        if (s.type === 'strong' || s.type === 'italic') walk(s.segments, slug)
      }
    }
    for (const a of articles) {
      for (const b of a.blocks) {
        if (b.type === 'paragraph') walk(parseInline(b.text), a.slug)
        if (b.type === 'bioList') b.entries.forEach((e) => walk(parseInline(e.text), a.slug))
        if (b.type === 'cardGrid') {
          if (b.intro) walk(parseInline(b.intro), a.slug)
          b.cards.forEach((c) => walk(parseInline(c.text), a.slug))
        }
      }
    }
    expect(missing).toEqual([])
  })
  it('every article image has title, description and a source label for its popover', () => {
    const gaps: string[] = []
    for (const a of articles) {
      const imgs: any[] = []
      if (a.heroImage) imgs.push(a.heroImage)
      for (const b of a.blocks) {
        if (b.type === 'figure') imgs.push(b.image)
        if (b.type === 'figurePair') imgs.push(...b.images)
        if (b.type === 'bioList') b.entries.forEach((e) => e.image && imgs.push(e.image))
      }
      for (const im of imgs) {
        if (!im.title?.trim()) gaps.push(`${a.slug}: image without title`)
        if (!(im.caption || im.context)) gaps.push(`${a.slug}: ${im.title} without description`)
        if (!im.sourceLabel?.trim()) gaps.push(`${a.slug}: ${im.title} without sourceLabel`)
      }
    }
    expect(gaps).toEqual([])
  })
})
