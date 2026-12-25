export const fail = (status, message) =>
  Object.assign(new Error(message), { status })
export const clean = (value, max = 100) =>
  typeof value === 'string' ? value.trim().slice(0, max) : ''
export const validEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
export const now = () => new Date().toISOString()
