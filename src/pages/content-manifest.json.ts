import type { APIRoute } from 'astro'
import { buildManifest } from '../lib/manifest'

export const GET: APIRoute = () =>
  new Response(JSON.stringify(buildManifest(), null, 1), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
