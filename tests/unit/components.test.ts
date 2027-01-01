import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SRC = fileURLToPath(new URL('../../src/', import.meta.url))
const readSrc = (rel: string) => readFileSync(join(SRC, rel), 'utf8')

const astroFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? astroFiles(join(dir, e.name)) : e.name.endsWith('.astro') ? [join(dir, e.name)] : [],
  )

const pageFiles = astroFiles(join(SRC, 'pages'))

describe('shared components (component consolidation, Michael)', () => {
  it('ArticleCard.astro exists and carries the learn-card class names', () => {
    const src = readSrc('components/ArticleCard.astro')
    expect(src.length).toBeGreaterThan(0)
    for (const cls of ['learn-card', 'learn-card-img', 'learn-card-body', 'class="tag"', 'class="views"']) {
      expect(src, cls).toContain(cls)
    }
    // per-variant behaviour preserved from the two original markups
    expect(src).toContain('cardImage')
    expect(src).toContain('heroImageFor')
    expect(src).toContain('(max-width: 760px) 92vw, (max-width: 1100px) 44vw, 340px')
    expect(src).toContain('(max-width: 760px) 56px, 340px')
    expect(src).toContain('related-card')
    expect(src).toContain('min read')
  })

  it('SourceNote.astro exists and carries the fig-source class name', () => {
    const src = readSrc('components/SourceNote.astro')
    expect(src.length).toBeGreaterThan(0)
    expect(src).toContain('fig-source')
    expect(src).toContain('noopener noreferrer')
    expect(src).toContain('note')
    expect(src).toContain('label')
  })

  it('Learning pages import ArticleCard; ArticleBlocks imports SourceNote', () => {
    expect(readSrc('pages/learning/index.astro'))
      .toMatch(/import ArticleCard from '\.\.\/\.\.\/components\/ArticleCard\.astro'/)
    expect(readSrc('pages/learning/[slug].astro'))
      .toMatch(/import ArticleCard from '\.\.\/\.\.\/components\/ArticleCard\.astro'/)
    expect(readSrc('components/ArticleBlocks.astro'))
      .toMatch(/import SourceNote from '\.\/SourceNote\.astro'/)
  })

  it('pages use the shared components instead of hand-rolled figure/card markup', () => {
    expect(pageFiles.length).toBeGreaterThan(0)
    for (const file of pageFiles) {
      const text = readFileSync(file, 'utf8')
      // Raw figure/card builders are banned; wrapper layout class names
      // passed around the shared components (fig-pair, wide-pair,
      // learn-cards, fig-source credit text) are allowed.
      expect(text, file).not.toContain('<figure class="fig')
      expect(text, file).not.toContain('fig fig-full')
      expect(text, file).not.toContain('<article class="learn-card')
      expect(text, file).not.toContain('learn-card-body')
      expect(text, file).not.toContain('learn-card-img')
    }
  })

  it('ArticleToc.astro is the shared floating TOC and replaces the old in-article block', () => {
    const toc = readSrc('components/ArticleToc.astro')
    // mockup v4 label + panel header (correction pass)
    expect(toc).toContain('Table of Contents')
    expect(toc).toContain('TABLE OF CONTENTS')
    expect(toc).toContain('prefers-reduced-motion')
    const page = readSrc('pages/learning/[slug].astro')
    expect(page).toMatch(/import ArticleToc from '\.\.\/\.\.\/components\/ArticleToc\.astro'/)
    expect(page).toContain('<ArticleToc headings={tocHeadings} />')
    expect(page).not.toContain('<nav class="toc"')
    expect(page).not.toContain('In this article')
  })

  it('pages that show figures reference the shared figure component', () => {
    expect(readSrc('pages/learning/[slug].astro'))
      .toMatch(/import ArticleFigure from '\.\.\/\.\.\/components\/ArticleFigure\.astro'/)
    expect(readSrc('pages/mysteries/index.astro'))
      .toMatch(/import ArticleFigure from '\.\.\/\.\.\/components\/ArticleFigure\.astro'/)
  })
})
