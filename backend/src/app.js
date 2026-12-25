import express from 'express'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { getConfig, projectRoot } from './config/config.js'
import { openDatabase } from './database/db.js'
import { createApiRouter } from './routes/index.js'
import { protectApi } from './middleware/request.middleware.js'
import { handleError } from './middleware/error.middleware.js'

export function makeApp(options = {}) {
  const config = getConfig(options)
  const { db, models } = openDatabase(config)
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '24kb' }))
  app.use('/api', protectApi, createApiRouter(models, config))
  const dist = resolve(projectRoot, 'frontend/dist')
  if (existsSync(dist)) {
    app.use(express.static(dist))
    app.get(/.*/, (req, res) => res.sendFile(resolve(dist, 'index.html')))
  }
  app.use(handleError)
  return { app, db }
}
