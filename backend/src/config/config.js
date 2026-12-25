import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const projectRoot = fileURLToPath(new URL('../../../', import.meta.url))
export const sessionMs = 7 * 24 * 60 * 60 * 1000
export const sessionCookie = 'sc_session'

export function getConfig(options = {}) {
  const config = {
    dbPath: process.env.DB_PATH || resolve(projectRoot, 'data/canteen.db'),
    vendorEmail: process.env.VENDOR_EMAIL || 'vendor@smartcanteen.test',
    vendorPassword: process.env.VENDOR_PASSWORD || 'CanteenDemo123!',
    adminEmail: process.env.ADMIN_EMAIL || 'admin@smartcanteen.test',
    adminPassword: process.env.ADMIN_PASSWORD || 'AdminDemo123!',
    production: process.env.NODE_ENV === 'production',
    demoMode: process.env.DEMO_MODE === 'true',
    ...options,
  }
  if (
    config.production &&
    (!process.env.VENDOR_EMAIL ||
      !process.env.VENDOR_PASSWORD ||
      config.vendorPassword === 'CanteenDemo123!')
  ) {
    throw new Error(
      'Set VENDOR_EMAIL and a unique VENDOR_PASSWORD before production startup',
    )
  }
  if (
    config.production &&
    (!process.env.ADMIN_EMAIL ||
      !process.env.ADMIN_PASSWORD ||
      config.adminPassword === 'AdminDemo123!' ||
      config.adminPassword.length < 16)
  ) {
    throw new Error(
      'Set ADMIN_EMAIL and a unique ADMIN_PASSWORD of at least 16 characters before production startup',
    )
  }
  return config
}

export function getAllowedOrigins() {
  return new Set(
    (
      process.env.ALLOWED_ORIGINS ||
      'http://127.0.0.1:5173,http://localhost:5173,http://127.0.0.1:4000,http://localhost:4000'
    )
      .split(',')
      .map((origin) => origin.trim()),
  )
}
