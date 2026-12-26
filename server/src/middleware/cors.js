import { env } from '../config/env.js'

/*
 * Task 07: CORS allows only the frontend's own address (CLIENT_ORIGIN: the Vercel URL on Render,
 * http://localhost:5173 by default). Every other origin gets no Access-Control-Allow-* headers, so a
 * browser on another site can neither read API answers nor get a preflight approved (which also keeps
 * the X-Requested-With CSRF guard effective).
 * Normally the browser does not even need CORS: Vercel (and the Vite dev server) forward /api to this
 * server from the same origin. The allowlist only matters if the frontend ever calls the API directly.
 */
const ALLOWED_ORIGIN = env.clientOrigin.trim().replace(/\/+$/, '')
const ALLOWED_METHODS = 'GET,POST,PUT,PATCH,DELETE'
const ALLOWED_HEADERS = 'Content-Type,X-Requested-With'

export function corsAllowlist(req, res, next) {
  const origin = req.get('Origin')
  res.vary('Origin')
  if (!origin || origin !== ALLOWED_ORIGIN) return next()

  res.set('Access-Control-Allow-Origin', origin)
  res.set('Access-Control-Allow-Credentials', 'true')
  if (req.method === 'OPTIONS' && req.get('Access-Control-Request-Method')) {
    res.set('Access-Control-Allow-Methods', ALLOWED_METHODS)
    res.set('Access-Control-Allow-Headers', ALLOWED_HEADERS)
    res.set('Access-Control-Max-Age', '600')
    return res.status(204).end()
  }
  next()
}
