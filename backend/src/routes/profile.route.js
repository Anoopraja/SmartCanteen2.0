import { Router } from 'express'
import { createLoginLimiter } from '../middleware/request.middleware.js'
export function createProfileRouter(controller, requireUser) {
  const router = Router()
  router.use(requireUser)
  router.get('/', controller.get)
  router.patch('/', controller.update)
  router.post('/password', createLoginLimiter(), controller.changePassword)
  return router
}
