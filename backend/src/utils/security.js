import {
  randomBytes,
  scryptSync,
  timingSafeEqual,
  createHash,
} from 'node:crypto'
import { sessionCookie } from '../config/config.js'

export function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  return salt + ':' + scryptSync(password, salt, 64).toString('hex')
}
export function verifyPassword(password, hash) {
  const [salt, digest] = hash.split(':')
  return timingSafeEqual(
    Buffer.from(digest, 'hex'),
    Buffer.from(hashPassword(password, salt).split(':')[1], 'hex'),
  )
}
export const hashToken = (token) =>
  createHash('sha256').update(token).digest('hex')
export function getSessionCookie(req) {
  const prefix = sessionCookie + '='
  const entry = (req.headers.cookie || '')
    .split(';')
    .map((x) => x.trim())
    .find((x) => x.startsWith(prefix))
  return entry?.substring(prefix.length) || ''
}
