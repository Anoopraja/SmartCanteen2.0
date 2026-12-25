import { Router } from 'express'
import { createLoginLimiter } from '../middleware/request.middleware.js'
export function createAuthRouter(controller, requireUser) {
  const router = Router()
  const limiter = createLoginLimiter()
  router.post('/register', limiter, controller.register)
  router.post('/login', limiter, controller.login)
  router.get('/me', requireUser, controller.me)
  router.post('/logout', controller.logout)
  return router
}
