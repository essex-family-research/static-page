import { gzipSync } from 'node:zlib'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import worker from '../../worker.mjs'

// Same-origin media proxy (Brave Shields blocks cross-origin image
// subresources on the mobile preview): /media/astro-public/* proxies to the
// fixed R2 host, every other /media/* path and any unsafe path 404s without
// fetching, non-GET/HEAD is 405, and only a whitelist of upstream headers
// is passed through.

const ORIGIN = 'https://preview.essexfr.org'
const UPSTREAM = 'https://public-media.essexfr.org/media/astro-public/home/mysteries-hero.webp'

const env = { ASSETS: { fetch: vi.fn() } }
let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>

function mediaRequest(path: string, init: RequestInit = {}) {
  return new Request(`${ORIGIN}${path}`, init)
}

beforeEach(() => {
  fetchMock = vi.fn<typeof fetch>()
  vi.stubGlobal('fetch', fetchMock)
  env.ASSETS.fetch.mockReset()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('worker /media/astro-public proxy', () => {
  it('GET on the allowlisted prefix proxies the fixed upstream, keeps content-type, sets cache + nosniff', async () => {
    fetchMock.mockResolvedValue(new Response('img', {
      status: 200,
      headers: {
        'content-type': 'image/webp',
        'content-length': '3',
        etag: '"abc"',
        'set-cookie': 'secret=1',
        'x-upstream-only': 'nope',
      },
    }))
    const res = await worker.fetch(mediaRequest('/media/astro-public/home/mysteries-hero.webp'), env)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith(UPSTREAM, expect.objectContaining({ method: 'GET' }))
    expect(env.ASSETS.fetch).not.toHaveBeenCalled()
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toBe('image/webp')
    expect(res.headers.get('etag')).toBe('"abc"')
    expect(res.headers.get('cache-control')).toBe('public, max-age=86400, stale-while-revalidate=604800')
    expect(res.headers.get('x-content-type-options')).toBe('nosniff')
    expect(res.headers.get('x-robots-tag')).toBe('noindex, nofollow')
    // whitelist only: upstream-only headers never pass through
    expect(res.headers.get('set-cookie')).toBeNull()
    expect(res.headers.get('x-upstream-only')).toBeNull()
    expect(await res.text()).toBe('img')
  })

  it('forwards Range and passes 206 + content-range through', async () => {
    fetchMock.mockResolvedValue(new Response('part', {
      status: 206,
      headers: {
        'content-type': 'video/mp4',
        'content-range': 'bytes 0-3/4096',
        'accept-ranges': 'bytes',
      },
    }))
    const res = await worker.fetch(
      mediaRequest('/media/astro-public/home/hero-video-slow.mp4', { headers: { range: 'bytes=0-3' } }),
      env,
    )
    const init = fetchMock.mock.calls[0][1]
    expect(new Headers(init?.headers).get('range')).toBe('bytes=0-3')
    expect(res.status).toBe(206)
    expect(res.headers.get('content-range')).toBe('bytes 0-3/4096')
    expect(res.headers.get('accept-ranges')).toBe('bytes')
    expect(res.headers.get('content-type')).toBe('video/mp4')
    expect(res.headers.get('cache-control')).toBe('public, max-age=86400, stale-while-revalidate=604800')
  })

  it('HEAD proxies with method HEAD and an empty body', async () => {
    fetchMock.mockResolvedValue(new Response(null, {
      status: 200,
      headers: { 'content-type': 'image/webp', 'content-length': '123' },
    }))
    const res = await worker.fetch(
      mediaRequest('/media/astro-public/home/mysteries-hero.webp', { method: 'HEAD' }),
      env,
    )
    expect(fetchMock).toHaveBeenCalledWith(UPSTREAM, expect.objectContaining({ method: 'HEAD' }))
    expect(res.status).toBe(200)
    expect(res.body).toBeNull()
    expect(res.headers.get('content-length')).toBe('123')
  })

  it('POST is 405 with Allow: GET, HEAD and never fetches', async () => {
    const res = await worker.fetch(
      mediaRequest('/media/astro-public/home/mysteries-hero.webp', { method: 'POST' }),
      env,
    )
    expect(res.status).toBe(405)
    expect(res.headers.get('allow')).toBe('GET, HEAD')
    expect(fetchMock).not.toHaveBeenCalled()
    expect(env.ASSETS.fetch).not.toHaveBeenCalled()
  })

  for (const path of [
    // other /media/* is never proxied
    '/media/other/image.webp',
    '/media/astro-public',
    // traversal — raw and percent-encoded (decoded segments)
    '/media/astro-public/../secret',
    '/media/astro-public/%2e%2e/secret',
    '/media/astro-public/%2e%2e%2fsecret',
    '/media/astro-public/home/%2e%2e/%2e%2e/secret',
    // empty segments ('//')
    '/media//astro-public/home/mysteries-hero.webp',
    '/media/astro-public//home/mysteries-hero.webp',
  ]) {
    it(`refuses ${path} with 404 and no fetch`, async () => {
      const res = await worker.fetch(mediaRequest(path), env)
      expect(res.status).toBe(404)
      expect(fetchMock).not.toHaveBeenCalled()
      expect(env.ASSETS.fetch).not.toHaveBeenCalled()
    })
  }

  it('passes an upstream 404 through with no-store', async () => {
    fetchMock.mockResolvedValue(new Response('gone', {
      status: 404,
      headers: { 'content-type': 'text/plain' },
    }))
    const res = await worker.fetch(mediaRequest('/media/astro-public/mysteries/not-there.webp'), env)
    expect(fetchMock).toHaveBeenCalledWith(
      'https://public-media.essexfr.org/media/astro-public/mysteries/not-there.webp',
      expect.objectContaining({ method: 'GET' }),
    )
    expect(res.status).toBe(404)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(res.headers.get('x-content-type-options')).toBe('nosniff')
  })
})

describe('worker asset handling stays untouched outside /media/', () => {
  it('serves a gzipped HTML asset candidate decompressed as text/html; charset=utf-8', async () => {
    // regression: the ext for TYPES must come from the filename extension
    // ('html'), not the basename ('index.html'), or gzipped HTML would be
    // served as application/octet-stream
    const html = '<!doctype html><html><body>hi</body></html>'
    env.ASSETS.fetch.mockImplementation(async (input: unknown) => {
      if (input instanceof URL && input.pathname === '/index.html.gz') {
        return new Response(gzipSync(Buffer.from(html)), { status: 200 })
      }
      return new Response(null, { status: 404 })
    })
    const res = await worker.fetch(mediaRequest('/index.html'), env)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toBe('text/html; charset=utf-8')
    expect(await res.text()).toBe(html)
  })

  it('non-media paths fall through to ASSETS', async () => {
    env.ASSETS.fetch.mockImplementation(async (input: unknown) => {
      // the real asset fetch (no .gz sibling); the gz candidate probes 404
      if (input instanceof Request) {
        return new Response('<html></html>', { status: 200, headers: { 'content-type': 'text/html' } })
      }
      return new Response(null, { status: 404 })
    })
    const res = await worker.fetch(mediaRequest('/mysteries/index.html'), env)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(env.ASSETS.fetch).toHaveBeenCalled()
    expect(res.status).toBe(200)
    expect(res.headers.get('x-robots-tag')).toBe('noindex, nofollow')
  })
})
