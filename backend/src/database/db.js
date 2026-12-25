import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { randomUUID } from 'node:crypto'
import { createSchema } from './schema.js'
import { menuSeed } from './seed.js'
import { createUserModel } from '../models/user.model.js'
import { createSessionModel } from '../models/session.model.js'
import { createMenuModel } from '../models/menu.model.js'
import { createOrderModel } from '../models/order.model.js'
import { hashPassword } from '../utils/security.js'

export function openDatabase(config) {
  if (config.dbPath !== ':memory:')
    mkdirSync(dirname(config.dbPath), { recursive: true })
  const db = new DatabaseSync(config.dbPath)
  createSchema(db)
  const models = {
    users: createUserModel(db),
    sessions: createSessionModel(db),
    menu: createMenuModel(db),
    orders: createOrderModel(db),
  }
  if (!models.users.findVendor()) {
    models.users.create({
      id: randomUUID(),
      name: 'Canteen Manager',
      email: config.vendorEmail.trim().toLowerCase(),
      passwordHash: hashPassword(config.vendorPassword),
      role: 'vendor',
    })
  }
  if (!models.users.findAdmin()) {
    models.users.create({
      id: randomUUID(),
      name: 'SmartCanteen Admin',
      email: config.adminEmail.trim().toLowerCase(),
      passwordHash: hashPassword(config.adminPassword),
      role: 'admin',
    })
  }
  if (!models.menu.count()) {
    for (const [
      name,
      category,
      description,
      price,
      emoji,
      color,
      minutes,
    ] of menuSeed) {
      models.menu.create({
        id: randomUUID(),
        name,
        category,
        description,
        price,
        emoji,
        color,
        minutes,
      })
    }
  }
  return { db, models }
}
