import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'
import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { clearSessionCookie, requireAuth, setSessionCookie, signSession } from '../middleware/auth.js'
import { User } from '../models/User.js'
import { asyncHandler, badRequest, conflict, unauthorized } from '../utils/http.js'
import { email as vEmail, str } from '../utils/validate.js'

const router = Router()
const BCRYPT_ROUNDS = 12
const MAX_PASSWORD = 4096 // abuse guard only — any non-empty password is accepted

/*
 * Passwords are hashed with bcrypt (cost 12). bcrypt reads only the first 72 bytes,
 * so the password is first reduced with SHA-256 — every character of a long password counts.
 */
const prehash = (password) => crypto.createHash('sha256').update(password, 'utf8').digest('base64')
const hashPassword = (password) => bcrypt.hash(prehash(password), BCRYPT_ROUNDS)
const verifyPassword = (password, hash) => bcrypt.compare(prehash(password), hash)

// Pre-computed hash used to keep login timing similar for unknown emails.
const DUMMY_HASH = bcrypt.hashSync(prehash('timing-equaliser-not-a-real-password'), BCRYPT_ROUNDS)

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'TOO_MANY_ATTEMPTS' } },
})

/* POST /api/auth/register — create the account, start a session. */
router.post('/register', authLimiter, asyncHandler(async (req, res) => {
  const name = str(req.body?.name, 'name', { min: 2, max: 80 })
  const email = vEmail(req.body?.email)
  // Any non-empty password is accepted as entered (never trimmed, no format rules).
  const password = req.body?.password
  if (typeof password !== 'string' || password.length === 0) throw badRequest('VALIDATION', { field: 'password', rule: 'required' })
  if (password.length > MAX_PASSWORD) throw badRequest('VALIDATION', { field: 'password', rule: 'max', max: MAX_PASSWORD })

  if (await User.exists({ email })) throw conflict('EMAIL_TAKEN')
  const passwordHash = await hashPassword(password)
  let user
  try {
    user = await User.create({ name, email, passwordHash, lastLoginAt: new Date() })
  } catch (err) {
    if (err?.code === 11000) throw conflict('EMAIL_TAKEN') // race with a concurrent registration
    throw err
  }
  setSessionCookie(res, signSession(user._id))
  res.status(201).json({ user: user.toPublic() })
}))

/* POST /api/auth/login — verify credentials against MongoDB. */
router.post('/login', authLimiter, asyncHandler(async (req, res) => {
  const email = vEmail(req.body?.email)
  const password = typeof req.body?.password === 'string' ? req.body.password : ''
  if (!password || password.length > MAX_PASSWORD) throw unauthorized('INVALID_CREDENTIALS')

  const user = await User.findOne({ email }).select('+passwordHash')
  const ok = await verifyPassword(password, user?.passwordHash || DUMMY_HASH)
  if (!user || !ok) throw unauthorized('INVALID_CREDENTIALS')

  user.lastLoginAt = new Date()
  await user.save()
  setSessionCookie(res, signSession(user._id))
  res.json({ user: user.toPublic() })
}))

/* POST /api/auth/logout */
router.post('/logout', (req, res) => {
  clearSessionCookie(res)
  res.json({ ok: true })
})

/* GET /api/auth/me — current session user (used to restore the session on reload). */
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.toPublic() })
})

export default router
