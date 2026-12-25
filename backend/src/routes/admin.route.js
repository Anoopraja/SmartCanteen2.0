import { Router } from 'express'
import { requireRole } from '../middleware/auth.middleware.js'
export function createAdminRouter(controller, requireUser) {
  const router = Router()
  router.use(requireUser, requireRole('admin'))
  router.get('/users', controller.listUsers)
  router.post('/staff', controller.createStaff)
  router.patch('/users/:id', controller.updateAccount)
  return router
}
