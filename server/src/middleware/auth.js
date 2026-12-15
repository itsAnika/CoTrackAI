import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import { env } from '../config/env.js'
import { User } from '../models/User.js'
import { unauthorized } from '../utils/http.js'

export const SESSION_COOKIE = 'cotrack_session'
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

export function signSession(userId) {
  return jwt.sign({ sub: userId.toString() }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
    algorithm: 'HS256',
  })
}

/* JWT lives in an httpOnly cookie: not readable by page scripts (XSS-safe), survives reloads. */
export function setSessionCookie(res, token) {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    maxAge: MAX_AGE_MS,
    path: '/',
  })
}

export function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE, { httpOnly: true, secure: env.isProduction, sameSite: 'lax', path: '/' })
}

/* Protect a route: verifies the session token and loads the user. */
export async function requireAuth(req, _res, next) {
  try {
    const token = req.cookies?.[SESSION_COOKIE]
    if (!token) throw unauthorized()
    let payload
    try {
      payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] })
    } catch {
      throw unauthorized('SESSION_EXPIRED')
    }
    if (!mongoose.isValidObjectId(payload.sub)) throw unauthorized()
    const user = await User.findById(payload.sub)
    if (!user) throw unauthorized()
    req.user = user
    next()
  } catch (err) {
    next(err)
  }
}
