import { randomBytes, randomUUID } from 'node:crypto'
import { sessionCookie, sessionMs } from '../config/config.js'
import { clean, validEmail, fail } from '../utils/http.js'
import {
  hashPassword,
  verifyPassword,
  getSessionCookie,
  hashToken,
} from '../utils/security.js'
import { publicUser } from '../models/user.model.js'

export function createAuthController({ users, sessions }, config) {
  const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.production,
    path: '/',
  }
  function startSession(req, res, user) {
    const token = randomBytes(32).toString('hex')
    const current = Date.now()
    sessions.removeExpired(current)
    const prior = getSessionCookie(req)
    if (prior) sessions.remove(hashToken(prior))
    sessions.create({
      tokenHash: hashToken(token),
      userId: user.id,
      expires: current + sessionMs,
    })
    res.cookie(sessionCookie, token, { ...cookieOptions, maxAge: sessionMs })
    res.json({ user: publicUser(user) })
  }
  return {
    register(req, res) {
      const name = clean(req.body?.name, 60)
      const email = clean(req.body?.email, 180).toLowerCase()
      const password = req.body?.password
      if (
        name.length < 2 ||
        !validEmail(email) ||
        typeof password !== 'string' ||
        password.length < 8 ||
        password.length > 128
      ) {
        throw fail(
          400,
          'Enter a name, valid email and password of 8–128 characters.',
        )
      }
      if (config.demoMode && !/\.(test|invalid)$/.test(email)) {
        throw fail(
          400,
          'This demo accepts synthetic .test or .invalid email addresses only.',
        )
      }
      if (users.findByEmail(email)) throw fail(409, 'Email already registered.')
      const user = users.create({
        id: randomUUID(),
        name,
        email,
        passwordHash: hashPassword(password),
        role: 'student',
      })
      startSession(req, res, user)
    },
    login(req, res) {
      const email = clean(req.body?.email, 180).toLowerCase()
      const password = req.body?.password
      if (typeof password !== 'string' || password.length > 128)
        throw fail(400, 'Enter email and password.')
      const user = users.findByEmail(email)
      if (!user || !user.is_active || !verifyPassword(password, user.password))
        throw fail(401, 'Incorrect email or password.')
      startSession(req, res, user)
    },
    me(req, res) {
      res.json({ user: publicUser(req.user) })
    },
    logout(req, res) {
      const token = getSessionCookie(req)
      if (token) sessions.remove(hashToken(token))
      res.clearCookie(sessionCookie, cookieOptions)
      res.json({ ok: true })
    },
  }
}
