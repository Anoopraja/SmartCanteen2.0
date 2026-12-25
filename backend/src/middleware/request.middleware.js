import { getAllowedOrigins } from '../config/config.js'
import { fail } from '../utils/http.js'

export function protectApi(req, res, next) {
  res.set('Cache-Control', 'no-store')
  res.set('X-Content-Type-Options', 'nosniff')
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const origin = req.headers.origin
    if (origin && !getAllowedOrigins().has(origin))
      return next(fail(403, 'Origin not allowed'))
    if (req.headers['sec-fetch-site'] === 'cross-site')
      return next(fail(403, 'Cross-site request blocked'))
    if (!req.is('application/json')) return next(fail(415, 'Send JSON'))
  }
  next()
}
export function createLoginLimiter() {
  const attempts = new Map()
  return function loginLimiter(req, res, next) {
    const key = req.ip
    const current = Date.now()
    for (const [ip, value] of attempts)
      if (value.until <= current) attempts.delete(ip)
    let value = attempts.get(key)
    if (!value) {
      value = { count: 0, until: current + 15 * 60 * 1000 }
      attempts.set(key, value)
    }
    if (++value.count > 20)
      return next(fail(429, 'Too many attempts. Try again in 15 minutes.'))
    next()
  }
}
