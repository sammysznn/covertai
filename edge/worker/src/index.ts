import type { ExportedHandler } from '@cloudflare/workers-types'

export interface Env {
  BACKEND_ORIGIN: string
  AUTH_TOKEN?: string
  CORS_ALLOW?: string
}

const buildHeaders = (origin: string | null, allowList?: string) => {
  const headers = new Headers()
  const allowOrigins = (allowList ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
  if (origin && allowOrigins.includes(origin)) {
    headers.set('Access-Control-Allow-Origin', origin)
    headers.set('Vary', 'Origin')
  }
  headers.set('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
  headers.set('Access-Control-Allow-Headers', 'Content-Type,Authorization')
  headers.set('Access-Control-Max-Age', '86400')
  return headers
}

const authenticate = (request: Request, token?: string) => {
  if (!token) return true
  const authHeader = request.headers.get('Authorization')
  if (!authHeader) return false
  const provided = authHeader.replace(/^Bearer\s+/i, '').trim()
  return provided === token
}

const handler: ExportedHandler<Env> = {
  async fetch(request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const corsHeaders = buildHeaders(request.headers.get('Origin'), env.CORS_ALLOW)

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders })
    }

    if (!authenticate(request, env.AUTH_TOKEN)) {
      corsHeaders.set('Content-Type', 'application/json')
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: corsHeaders,
      })
    }

    if (!env.BACKEND_ORIGIN) {
      corsHeaders.set('Content-Type', 'application/json')
      return new Response(JSON.stringify({ error: 'BACKEND_ORIGIN not configured' }), {
        status: 500,
        headers: corsHeaders,
      })
    }

    const backend = new URL(env.BACKEND_ORIGIN)
    const target = new URL(url.pathname.replace(/^\/api\//, '/'), backend)
    target.search = url.search

    const proxyHeaders = new Headers(request.headers)
    proxyHeaders.delete('host')

    const backendResponse = await fetch(target.toString(), {
      method: request.method,
      headers: proxyHeaders,
      body: ['GET', 'HEAD'].includes(request.method) ? undefined : request.body,
      duplex: request.method === 'GET' ? undefined : 'half',
    })

    const responseHeaders = new Headers(backendResponse.headers)
    corsHeaders.forEach((value, key) => responseHeaders.set(key, value))

    return new Response(backendResponse.body, {
      status: backendResponse.status,
      statusText: backendResponse.statusText,
      headers: responseHeaders,
    })
  },
}

export default handler
