import { getStore } from '@netlify/blobs'
import { parseResourceCatalog } from '../../core/tvbox/resource-catalog.mjs'

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Cache-Control': 'no-store',
  'Netlify-CDN-Cache-Control': 'no-store'
}

export default async function handler(request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return Response.json({ error: 'Method not allowed' }, { status: 405, headers: { ...headers, Allow: 'GET, HEAD' } })
  }
  try {
    const store = getStore({ name: 'tvbox-catalog', consistency: 'strong' })
    const text = await store.get('resources.json', { type: 'text' })
    if (text === null) return Response.json({ error: 'Catalog is not configured' }, { status: 404, headers })
    const catalog = parseResourceCatalog(text)
    return new Response(request.method === 'HEAD' ? null : JSON.stringify(catalog), {
      headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' }
    })
  } catch {
    return Response.json({ error: 'Catalog is unavailable or invalid' }, { status: 503, headers })
  }
}
