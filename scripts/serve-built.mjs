// Local parity server for the built preview (used by Playwright instead of
// `python3 -m http.server`): serves the same static assets the Preview
// Worker serves, and proxies /media/astro-public/* to R2
// (public-media.essexfr.org) exactly like worker.mjs — GET/HEAD only, Range
// forwarded, status/content-type/content-range/cache-control passed through,
// every other /media/* path 404 — so tests exercise same-origin media.
// Usage: node scripts/serve-built.mjs [port]   (default 4321, 127.0.0.1)
import { createServer } from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Readable } from 'node:stream'

const ROOT = fileURLToPath(new URL('../.cloudflare/output/v1/workers/default/assets/', import.meta.url))
const MEDIA_PREFIX = '/media/astro-public/'
const MEDIA_UPSTREAM = 'https://public-media.essexfr.org'
const MEDIA_HEADERS = ['content-type', 'content-length', 'content-range', 'accept-ranges', 'etag', 'last-modified']
const MEDIA_CACHE_OK = 'public, max-age=86400, stale-while-revalidate=604800'

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
}

const PORT = Number(process.argv[2] ?? 4321)

function plain(res, status, text) {
  res.writeHead(status, {
    'content-type': 'text/plain; charset=utf-8',
    'x-content-type-options': 'nosniff',
  })
  res.end(text)
}

// Same path rules as worker.mjs: backslashes, empty segments ('//') and
// raw/percent-encoded '.'/'..' segments are refused.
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

async function proxyMedia(req, res, pathname, search) {
  const headers = new Headers()
  const range = req.headers.range
  if (range) headers.set('range', range)
  const upstream = await fetch(`${MEDIA_UPSTREAM}${pathname}${search}`, { method: req.method, headers })
  const out = {}
  for (const name of MEDIA_HEADERS) {
    const value = upstream.headers.get(name)
    if (value !== null) out[name] = value
  }
  const ok = upstream.ok || upstream.status === 206
  out['cache-control'] = ok ? MEDIA_CACHE_OK : 'no-store'
  out['x-content-type-options'] = 'nosniff'
  res.writeHead(upstream.status, out)
  if (req.method === 'HEAD' || !upstream.body) {
    res.end()
    return
  }
  Readable.fromWeb(upstream.body).pipe(res)
}

function serveFile(req, res, file) {
  const stat = statSync(file)
  const type = TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream'
  res.writeHead(200, {
    'content-type': type,
    'content-length': stat.size,
    'x-content-type-options': 'nosniff',
    'cache-control': 'no-cache',
  })
  if (req.method === 'HEAD') {
    res.end()
    return
  }
  createReadStream(file).pipe(res)
}

const server = createServer(async (req, res) => {
  const method = (req.method ?? 'GET').toUpperCase()
  if (method !== 'GET' && method !== 'HEAD') {
    res.setHeader('allow', 'GET, HEAD')
    plain(res, 405, 'method not allowed')
    return
  }
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? '127.0.0.1'}`)
  const { pathname } = url
  if (pathname === '/media' || pathname.startsWith('/media/')) {
    if (unsafeMediaPath(pathname) || !pathname.startsWith(MEDIA_PREFIX)) {
      plain(res, 404, 'not found')
      return
    }
    await proxyMedia(req, res, pathname, url.search)
    return
  }
  // Static assets: decode, then refuse anything that escapes ROOT.
  let decoded
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    plain(res, 404, 'not found')
    return
  }
  const rel = normalize(decoded).replace(/^(\.\.(\/|\\|$))+/, '')
  const file = join(ROOT, rel)
  if (file !== ROOT && !file.startsWith(ROOT.endsWith(sep) ? ROOT : ROOT + sep)) {
    plain(res, 404, 'not found')
    return
  }
  const stat = existsSync(file) ? statSync(file) : null
  if (stat?.isDirectory()) {
    if (!pathname.endsWith('/')) {
      res.writeHead(301, { location: `${pathname}/${url.search}` })
      res.end()
      return
    }
    const index = join(file, 'index.html')
    if (existsSync(index)) {
      serveFile(req, res, index)
      return
    }
  } else if (stat?.isFile()) {
    serveFile(req, res, file)
    return
  }
  plain(res, 404, 'not found')
})

server.listen(PORT, '127.0.0.1', () => {
  console.log(`serve-built: http://127.0.0.1:${PORT} -> ${ROOT}`)
})
