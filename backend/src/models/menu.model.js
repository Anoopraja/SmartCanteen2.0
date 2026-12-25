export function createMenuModel(db) {
  return {
    list() {
      return db
        .prepare('SELECT * FROM menu ORDER BY rowid')
        .all()
        .map((item) => ({ ...item, available: !!item.available }))
    },
    count() {
      return db.prepare('SELECT COUNT(*) n FROM menu').get().n
    },
    findById(id) {
      return db.prepare('SELECT * FROM menu WHERE id=?').get(id)
    },
    setAvailable(id, available) {
      db.prepare('UPDATE menu SET available=? WHERE id=?').run(+available, id)
    },
    update(id, { name, category, description, price, minutes, emoji }) {
      db.prepare(
        'UPDATE menu SET name=?,category=?,description=?,price=?,minutes=?,emoji=? WHERE id=?',
      ).run(name, category, description, price, minutes, emoji, id)
    },
    create({
      id,
      name,
      category,
      description,
      price,
      emoji,
      color,
      minutes,
      available = true,
    }) {
      db.prepare('INSERT INTO menu VALUES(?,?,?,?,?,?,?,?,?)').run(
        id,
        name,
        category,
        description,
        price,
        emoji,
        color,
        minutes,
        +available,
      )
    },
  }
}
