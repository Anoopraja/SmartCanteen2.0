import { clean, fail } from '../utils/http.js'
import { publicUser } from '../models/user.model.js'
import {
  hashPassword,
  verifyPassword,
  getSessionCookie,
  hashToken,
} from '../utils/security.js'

export function createProfileController({ users, sessions }, config) {
  return {
    get(req, res) {
      res.json({ user: publicUser(req.user) })
    },
    update(req, res) {
      const name = clean(req.body?.name, 60)
      const phone = clean(req.body?.phone, 20)
      if (name.length < 2)
        throw fail(400, 'Enter a name of at least two characters.')
      if (phone && !/^\+?[0-9 ()-]{7,20}$/.test(phone))
        throw fail(400, 'Enter a valid phone number or leave it blank.')
      // A hosted demo must not collect real phone numbers.
      if (config.demoMode && phone)
        throw fail(400, 'Phone numbers are disabled in the hosted demo.')
      const user = users.updateProfile(req.user.id, name, phone)
      res.json({ user: publicUser(user) })
    },
    changePassword(req, res) {
      const { currentPassword, newPassword } = req.body || {}
      if (
        typeof currentPassword !== 'string' ||
        currentPassword.length > 128 ||
        typeof newPassword !== 'string' ||
        newPassword.length < 8 ||
        newPassword.length > 128
      ) {
        throw fail(
          400,
          'Provide your current password and a new password of 8–128 characters.',
        )
      }
      if (!verifyPassword(currentPassword, req.user.password))
        throw fail(401, 'Current password is incorrect.')
      if (currentPassword === newPassword)
        throw fail(400, 'Choose a different password.')
      users.updatePassword(req.user.id, hashPassword(newPassword))
      sessions.removeOtherSessions(
        req.user.id,
        hashToken(getSessionCookie(req)),
      )
      res.json({ ok: true })
    },
  }
}
