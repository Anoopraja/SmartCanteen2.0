import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

const value = process.env.BACKEND_URL
if (!value) throw new Error('Set BACKEND_URL to the HTTPS Render service origin before building.')
let url
try { url = new URL(value) } catch { throw new Error('Invalid BACKEND_URL.') }
if (url.protocol !== 'https:' || url.pathname !== '/' || url.search || url.hash || url.username || url.password) {
  throw new Error('BACKEND_URL must be an HTTPS origin, not a path or credential.')
}
execFileSync('npm', ['run', 'build'], {
  stdio: 'inherit',
  env: { ...process.env, VITE_DEMO_MODE: process.env.DEMO_MODE || 'true' },
})
// Same-origin browser API and cookie flow. API rewrite must precede SPA fallback.
writeFileSync('frontend/dist/_redirects', `/api/* ${url.origin}/api/:splat 200!\n/* /index.html 200\n`)
