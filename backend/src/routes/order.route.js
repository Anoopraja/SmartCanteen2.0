import { Router } from 'express'
import { requireRole } from '../middleware/auth.middleware.js'
export function createOrderRouter(controller, requireUser) {
  const router = Router()
  router.use(requireUser, requireRole('student'))
  router.get('/', controller.listStudent)
  router.post('/', controller.place)
  router.post('/:id/cancel', controller.cancel)
  return router
}
