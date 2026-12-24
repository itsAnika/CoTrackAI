/*
 * Small fetch wrapper for the coTrack AI API.
 * - Same-origin requests (Vite proxies /api to Express in dev), session in an httpOnly cookie.
 * - Mutating requests carry X-Requested-With (the API's CSRF guard).
 * - Errors are thrown as ApiError with a stable `code` the UI translates.
 */
import { mockApi } from './mock'

export class ApiError extends Error {
  constructor(status, code, details) {
    super(code)
    this.status = status
    this.code = code
    this.details = details
  }
}

/* No backend yet → answer from mock.js. Set VITE_USE_MOCK=false in client/.env to use the real API. */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

export async function api(path, { method = 'GET', body, query } = {}) {
  if (USE_MOCK) {
    try {
      return await mockApi(path, { method, body, query })
    } catch (err) {
      throw new ApiError(err.status ?? 500, err.code ?? 'SERVER_ERROR', err.details)
    }
  }
  const url = new URL('/api' + path, window.location.origin)
  if (query) Object.entries(query).forEach(([k, v]) => v !== undefined && v !== null && v !== '' && url.searchParams.set(k, v))
  let res
  try {
    res = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(method !== 'GET' && { 'X-Requested-With': 'coTrack' }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'NETWORK')
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    // No JSON body = the request never reached the API (dev proxy: backend not running → 502/504).
    if (!data) throw new ApiError(res.status, [502, 503, 504].includes(res.status) ? 'SERVER_UNREACHABLE' : 'SERVER_ERROR')
    throw new ApiError(res.status, data.error?.code || 'SERVER_ERROR', data.error?.details)
  }
  return data
}

/* User's local calendar day, "YYYY-MM-DD" — sent so the server buckets days in the user's timezone. */
export function localToday() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
