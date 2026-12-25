import { Router } from 'express'
import { createProfileRouter } from './profile.route.js'
import { createAdminRouter } from './admin.route.js'
import { createProfileController } from '../controllers/profile.controller.js'
import { createAdminController } from '../controllers/admin.controller.js'
import { createAuthRouter } from './auth.route.js'
import { createMenuRouter } from './menu.route.js'
import { createOrderRouter } from './order.route.js'
import { createVendorRouter } from './vendor.route.js'
import { createAuthController } from '../controllers/auth.controller.js'
import { createMenuController } from '../controllers/menu.controller.js'
import { createOrderController } from '../controllers/order.controller.js'
import { createRequireUser } from '../middleware/auth.middleware.js'
import { notFound } from '../middleware/error.middleware.js'

export function createApiRouter(models, config) {
  const router = Router()
  const requireUser = createRequireUser(models.sessions)
  const auth = createAuthController(models, config)
  const menu = createMenuController(models)
  const orders = createOrderController(models)
  router.get('/health', (req, res) => res.json({ ok: true }))
  router.use('/auth', createAuthRouter(auth, requireUser))
  router.use('/menu', createMenuRouter(menu))
  router.use(
    '/profile',
    createProfileRouter(createProfileController(models, config), requireUser),
  )
  router.use(
    '/admin',
    createAdminRouter(createAdminController(models, config), requireUser),
  )
  router.use('/orders', createOrderRouter(orders, requireUser))
  router.use('/vendor', createVendorRouter(orders, menu, requireUser))
  router.use(notFound)
  return router
}
