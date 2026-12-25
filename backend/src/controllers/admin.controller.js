import { randomUUID } from 'node:crypto'
import { clean, fail, validEmail } from '../utils/http.js'
import { hashPassword } from '../utils/security.js'
import { publicUser } from '../models/user.model.js'

export function createAdminController({ users, sessions }, config) {
  return {
    listUsers(req, res) {
      const list = users.list().map(publicUser)
      res.json({ users: list })
    },
    createStaff(req, res) {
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
          'Enter name, valid email and a password of 8–128 characters.',
        )
      }
      if (config.demoMode && !/\.(test|invalid)$/.test(email))
        throw fail(
          400,
          'Use a synthetic .test or .invalid email address in the demo.',
        )
      if (users.findByEmail(email)) throw fail(409, 'Email already registered.')
      const user = users.create({
        id: randomUUID(),
        name,
        email,
        passwordHash: hashPassword(password),
        role: 'vendor',
      })
      res.status(201).json({ user: publicUser(user) })
    },
    updateAccount(req, res) {
      const user = users.findById(req.params.id)
      if (!user) throw fail(404, 'Account not found.')
      // Admin is a separately seeded owner account. This dashboard cannot promote or lock out admins.
      if (user.role === 'admin' || user.id === req.user.id)
        throw fail(403, 'Administrator accounts cannot be modified here.')
      const { role, isActive } = req.body || {}
      if (role !== undefined && !['student', 'vendor'].includes(role))
        throw fail(400, 'Choose Student or Canteen Staff.')
      if (isActive !== undefined && typeof isActive !== 'boolean')
        throw fail(400, 'isActive must be true or false.')
      if (role === undefined && isActive === undefined)
        throw fail(400, 'No account changes provided.')
      const next = {
        role: role ?? user.role,
        isActive: isActive ?? !!user.is_active,
      }
      const result = users.updateAccount(user.id, next)
      if (next.role !== user.role || !next.isActive)
        sessions.removeForUser(user.id)
      res.json({ user: publicUser(result) })
    },
  }
}
