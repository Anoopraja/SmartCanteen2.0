import { Router } from 'express'
import { requireRole } from '../middleware/auth.middleware.js'
export function createVendorRouter(
  orderController,
  menuController,
  requireUser,
) {
  const router = Router()
  router.use(requireUser, requireRole('vendor'))
  router.get('/orders', orderController.listVendor)
  router.patch('/orders/:id', orderController.updateStatus)
  router.post('/menu', menuController.create)
  router.patch('/menu/:id', menuController.setAvailable)
  return router
}
