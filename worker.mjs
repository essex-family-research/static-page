// Preview Worker: serves static assets with noindex. Large text assets
// (HTML/CSS/JS/JSON/SVG) are stored gzipped (`<path>.gz`) so deploy
// uploads stay within API argument limits; this worker expands them.
//
// Same-origin media: /media/astro-public/* is proxied to R2
// (public-media.essexfr.org) so pages load no cross-origin images —
// Brave Shields on the mobile preview blocks those subresources, which
// left the Mysteries preview with no images at all. Everything else
// under /media/ is refused (fixed host + fixed prefix: not an open proxy).
const TYPES = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  json: 'application/json; charset=utf-8',
  xml: 'application/xml; charset=utf-8',
  svg: 'image/svg+xml',
  txt: 'text/plain; charset=utf-8',
}

const MEDIA_PREFIX = '/media/astro-public/'
const MEDIA_UPSTREAM = 'https://public-media.essexfr.org'
// Only these upstream headers are ever passed through.
const MEDIA_HEADERS = ['content-type', 'content-length', 'content-range', 'accept-ranges', 'etag', 'last-modified']
const MEDIA_CACHE_OK = 'public, max-age=86400, stale-while-revalidate=604800'

function gzCandidates(pathname) {
  if (pathname.endsWith('/')) return [`${pathname}index.html.gz`]
  const last = pathname.split('/').pop()
  if (!last.includes('.')) return [`${pathname}/index.html.gz`, `${pathname}.html.gz`]
  return [`${pathname}.gz`]
}

// Pathnames we refuse to proxy: backslashes, empty segments ('//') and
// '.' / '..' segments — raw or percent-encoded (decoded per segment, so
// %2e%2e, .%2e and encoded separators cannot smuggle a traversal past).
function unsafeMediaPath(pathname) {
  if (pathname.includes('\\')) return true
  for (const segment of pathname.split('/').slice(1)) {
    if (segment === '') return true
    let decoded
    try {
      decoded = decodeURIComponent(segment)
    } catch {
      return true
    }
    if (decoded === '' || decoded === '.' || decoded === '..') return true
    if (decoded.includes('/') || decoded.includes('\\')) return true
  }
  return false
}

function mediaPlain(status, text) {
  return new Response(text, {
    status,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'x-content-type-options': 'nosniff',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  })
}

// Proxy one allowlisted media path to R2: fixed upstream host, Range
// forwarded, status (incl. 206/404) and a small header whitelist passed
// through; everything else about the upstream response is dropped.
async function proxyMedia(request, url) {
  const method = request.method.toUpperCase()
  const headers = new Headers()
  const range = request.headers.get('range')
  if (range) headers.set('range', range)
  const upstream = await fetch(`${MEDIA_UPSTREAM}${url.pathname}${url.search}`, { method, headers })
  const out = new Headers()
  for (const name of MEDIA_HEADERS) {
    const value = upstream.headers.get(name)
    if (value !== null) out.set(name, value)
  }
  const ok = upstream.ok || upstream.status === 206
  out.set('cache-control', ok ? MEDIA_CACHE_OK : 'no-store')
  out.set('x-content-type-options', 'nosniff')
  out.set('X-Robots-Tag', 'noindex, nofollow')
  return new Response(method === 'HEAD' ? null : upstream.body, {
    status: upstream.status,
    headers: out,
  })
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/media' || url.pathname.startsWith('/media/')) {
      const method = request.method.toUpperCase()
      if (method !== 'GET' && method !== 'HEAD') {
        const res = mediaPlain(405, 'method not allowed')
        res.headers.set('allow', 'GET, HEAD')
        return res
      }
      if (unsafeMediaPath(url.pathname) || !url.pathname.startsWith(MEDIA_PREFIX)) {
        return mediaPlain(404, 'not found')
      }
      return proxyMedia(request, url)
    }
    for (const candidate of gzCandidates(url.pathname)) {
      const gz = await env.ASSETS.fetch(new URL(candidate, url))
      if (gz.ok && gz.body) {
        const ext = candidate.replace(/\.gz$/, '').split('.').pop()
        const body = gz.body.pipeThrough(new DecompressionStream('gzip'))
        return new Response(body, {
          headers: {
            'content-type': TYPES[ext] ?? 'application/octet-stream',
            'X-Robots-Tag': 'noindex, nofollow',
            'cache-control': 'public, max-age=0, must-revalidate',
          },
        })
      }
    }
    const res = await env.ASSETS.fetch(request)
    const headers = new Headers(res.headers)
    headers.set('X-Robots-Tag', 'noindex, nofollow')
    return new Response(res.body, { status: res.status, headers })
  },
}
