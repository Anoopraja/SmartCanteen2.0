import { randomUUID } from 'node:crypto'
import { clean, fail } from '../utils/http.js'

function validateMenu(body = {}) {
  const name = clean(body.name, 60)
  const category = clean(body.category, 30)
  const description = clean(body.description, 160)
  const { price, minutes } = body
  const emoji = clean(body.emoji, 8) || '🍴'
  if (
    !name ||
    !['Meals', 'Snacks', 'Drinks'].includes(category) ||
    !Number.isInteger(price) ||
    price < 1 ||
    price > 10000 ||
    !Number.isInteger(minutes) ||
    minutes < 1 ||
    minutes > 60
  ) {
    throw fail(400, 'Enter name, category, rupee price and prep time (1–60).')
  }
  return { name, category, description, price, emoji, minutes }
}

export function createMenuController({ menu }) {
  return {
    list(req, res) {
      res.json({ menu: menu.list() })
    },
    setAvailable(req, res) {
      const item = menu.findById(req.params.id)
      if (!item) throw fail(404, 'Menu item not found.')
      if (typeof req.body?.available !== 'boolean')
        throw fail(400, 'Availability must be true or false.')
      menu.setAvailable(item.id, req.body.available)
      res.json({ ok: true })
    },
    create(req, res) {
      menu.create({
        id: randomUUID(),
        ...validateMenu(req.body || {}),
        color: '#e5dbc3',
      })
      res.status(201).json({ ok: true })
    },
    update(req, res) {
      const item = menu.findById(req.params.id)
      if (!item) throw fail(404, 'Menu item not found.')
      menu.update(item.id, validateMenu(req.body || {}))
      res.json({ ok: true })
    },
  }
}
