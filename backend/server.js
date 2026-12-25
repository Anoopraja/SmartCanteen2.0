import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { projectRoot } from './src/config/config.js'
import { makeApp } from './src/app.js'

export { makeApp }

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const envFile = resolve(projectRoot, '.env')
  if (existsSync(envFile)) process.loadEnvFile(envFile)
  const { app } = makeApp()
  const port = Number(process.env.PORT || 4000)
  app.listen(port, process.env.HOST || '127.0.0.1', () =>
    console.log('SmartCanteen API: http://127.0.0.1:' + port),
  )
}
