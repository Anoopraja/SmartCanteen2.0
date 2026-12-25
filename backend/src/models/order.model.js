export function createOrderModel(db) {
  return {
    listForStudent(userId) {
      return db
        .prepare('SELECT * FROM orders WHERE user_id=? ORDER BY created DESC')
        .all(userId)
    },
    listForVendor() {
      return db
        .prepare(
          'SELECT o.*,u.name customer FROM orders o JOIN users u ON u.id=o.user_id ORDER BY o.created DESC LIMIT 500',
        )
        .all()
    },
    countActive(userId) {
      return db
        .prepare(
          "SELECT COUNT(*) n FROM orders WHERE user_id=? AND status IN ('placed','preparing','ready')",
        )
        .get(userId).n
    },
    findById(id) {
      return db.prepare('SELECT * FROM orders WHERE id=?').get(id)
    },
    findOwned(id, userId) {
      return db
        .prepare('SELECT * FROM orders WHERE id=? AND user_id=?')
        .get(id, userId)
    },
    create(order) {
      db.prepare('INSERT INTO orders VALUES(?,?,?,?,?,?,?,?,?,?)').run(
        order.id,
        order.user_id,
        order.status,
        order.items,
        order.total,
        order.code,
        order.created,
        order.updated,
        order.eta,
        order.note,
      )
    },
    setStatus(id, status, updated) {
      db.prepare('UPDATE orders SET status=?,updated=? WHERE id=?').run(
        status,
        updated,
        id,
      )
    },
  }
}
// Staff never receive the pickup code. Only the owning student gets it when ready.
export function publicOrder(order, vendor = false) {
  return {
    id: order.id,
    status: order.status,
    items: JSON.parse(order.items),
    total: order.total,
    created: order.created,
    updated: order.updated,
    eta: order.eta,
    note: order.note,
    customer: order.customer,
    ...(!vendor && order.status === 'ready' ? { pickupCode: order.code } : {}),
  }
}
