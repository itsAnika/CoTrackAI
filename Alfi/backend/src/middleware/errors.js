import { ApiError } from '../utils/http.js'

export function notFoundHandler(req, res) {
  res.status(404).json({ error: { code: 'NOT_FOUND' } })
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: { code: err.code, details: err.details } })
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'INVALID_JSON' } })
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE' } })
  }
  if (err?.name === 'ValidationError' || err?.name === 'CastError') {
    return res.status(400).json({ error: { code: 'VALIDATION' } })
  }
  if (err?.code === 11000) {
    return res.status(409).json({ error: { code: 'DUPLICATE' } })
  }
  // Unexpected: log without request bodies (may contain passwords) and without secrets.
  console.error('[api] unexpected error:', err?.name, err?.message?.replace(/mongodb(\+srv)?:\/\/\S+/g, '<redacted-uri>'))
  res.status(500).json({ error: { code: 'SERVER_ERROR' } })
}

/*
 * CSRF guard: state-changing requests must carry a custom header.
 * Browsers cannot send it cross-site without a CORS preflight, which this API never approves.
 */
export function requireAppHeader(req, res, next) {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && req.get('X-Requested-With') !== 'coTrack') {
    return res.status(403).json({ error: { code: 'FORBIDDEN' } })
  }
  next()
}
