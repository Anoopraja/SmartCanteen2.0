export function notFound(req, res) {
  res.status(404).json({ message: 'Route not found.' })
}
export function handleError(err, req, res, next) {
  if (err.status >= 400 && err.status < 500)
    return res.status(err.status).json({ message: err.message })
  console.error('Server request failed:', err.message)
  res.status(500).json({ message: 'Unexpected server error.' })
}
