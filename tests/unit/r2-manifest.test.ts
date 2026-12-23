import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { verifyManifest, validateManifestShape, publicUrl } from '../../scripts/verify-r2-manifest.mjs'

let root: string
beforeEach(() => { root = mkdtempSync(join(tmpdir(), 'r2-manifest-')) })
afterEach(() => { rmSync(root, { recursive: true, force: true }) })

function writeAsset(key: string, content: string) {
  const full = join(root, 'r2-assets', key)
  mkdirSync(join(full, '..'), { recursive: true })
  writeFileSync(full, content)
  return {
    localPath: `r2-assets/${key}`,
    key,
    sha256: createHash('sha256').update(content).digest('hex'),
    bytes: Buffer.byteLength(content),
    sourceUrl: 'https://example.org/photo',
    licence: 'CC BY 4.0',
    attribution: 'Photo by Example',
  }
}

describe('verifyManifest', () => {
  it('accepts a manifest that matches the files on disk', () => {
    const asset = writeAsset('astro-public/learning/a-960.webp', 'fake-webp-bytes')
    const { errors } = verifyManifest({ version: 1, assets: [asset] }, root)
    expect(errors).toEqual([])
  })

  it('rejects a sha256 mismatch', () => {
    const asset = writeAsset('astro-public/learning/a-960.webp', 'fake-webp-bytes')
    asset.sha256 = '0'.repeat(64)
    const { errors } = verifyManifest({ version: 1, assets: [asset] }, root)
    expect(errors.some((e) => e.includes('sha256 mismatch'))).toBe(true)
  })

  it('rejects a bytes mismatch', () => {
    const asset = writeAsset('astro-public/learning/a-960.webp', 'fake-webp-bytes')
    asset.bytes += 1
    const { errors } = verifyManifest({ version: 1, assets: [asset] }, root)
    expect(errors.some((e) => e.includes('bytes mismatch'))).toBe(true)
  })

  it('rejects a missing file and an extra unlisted file', () => {
    const asset = writeAsset('astro-public/learning/a-960.webp', 'x')
    writeAsset('astro-public/learning/extra-960.webp', 'y')
    const missing = { ...asset, key: 'astro-public/learning/gone-960.webp', localPath: 'r2-assets/astro-public/learning/gone-960.webp' }
    const { errors } = verifyManifest({ version: 1, assets: [asset, missing] }, root)
    expect(errors.some((e) => e.includes('missing file'))).toBe(true)
    expect(errors.some((e) => e.includes('extra file'))).toBe(true)
  })

  it('accepts an empty manifest with no files', () => {
    const { errors } = verifyManifest({ version: 1, assets: [] }, root)
    expect(errors).toEqual([])
  })
})

describe('validateManifestShape', () => {
  const base = {
    localPath: 'r2-assets/astro-public/a.webp',
    key: 'astro-public/a.webp',
    sha256: 'a'.repeat(64),
    bytes: 10,
    sourceUrl: 'https://example.org/a',
    licence: 'CC0',
    attribution: 'Example',
  }

  it('rejects keys outside astro-public/ and path traversal', () => {
    for (const key of ['media/prod/a.webp', 'astro-public/../prod/a.webp', '/astro-public/a.webp', 'astro-public/a.exe']) {
      const errors = validateManifestShape({ version: 1, assets: [{ ...base, key, localPath: `r2-assets/${key}` }] })
      expect(errors.length).toBeGreaterThan(0)
    }
  })

  it('rejects localPath that does not equal r2-assets/<key>', () => {
    const errors = validateManifestShape({ version: 1, assets: [{ ...base, localPath: 'public/a.webp' }] })
    expect(errors.some((e) => e.includes('localPath'))).toBe(true)
  })

  it('rejects duplicate keys and missing licence/attribution/sourceUrl', () => {
    const errors = validateManifestShape({
      version: 1,
      assets: [base, { ...base, licence: '', attribution: '', sourceUrl: 'http://example.org/a' }],
    })
    expect(errors.some((e) => e.includes('duplicate'))).toBe(true)
    expect(errors.some((e) => e.includes('licence'))).toBe(true)
    expect(errors.some((e) => e.includes('attribution'))).toBe(true)
    expect(errors.some((e) => e.includes('sourceUrl'))).toBe(true)
  })
})

describe('publicUrl', () => {
  it('builds media/astro-public URLs (no env in the path)', () => {
    expect(publicUrl('astro-public/a.webp')).toBe('https://public-media.essexfr.org/media/astro-public/a.webp')
    expect(publicUrl('astro-public/learning/a-960.webp')).toBe('https://public-media.essexfr.org/media/astro-public/learning/a-960.webp')
  })

  it('never produces a /staging/ or /prod/ URL segment', () => {
    for (const key of ['astro-public/a.webp', 'astro-public/learning/a-960.webp']) {
      const url = publicUrl(key)
      expect(url).not.toContain('/staging/')
      expect(url).not.toContain('/prod/')
    }
  })
})
