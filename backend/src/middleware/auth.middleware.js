import { getSessionCookie, hashToken } from '../utils/security.js'
import { fail } from '../utils/http.js'

export function createRequireUser(sessions) {
  return function requireUser(req, res, next) {
    const token = getSessionCookie(req)
    if (!token || token.length !== 64) return next(fail(401, 'Sign in first.'))
    const user = sessions.findUser(hashToken(token), Date.now())
    if (!user) return next(fail(401, 'Session expired. Sign in again.'))
    req.user = user
    next()
  }
}
export const requireRole = (role) => (req, res, next) =>
  req.user.role === role ? next() : next(fail(403, 'Not allowed'))
