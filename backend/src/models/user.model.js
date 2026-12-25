export function createUserModel(db) {
  return {
    findByEmail(email) {
      return db.prepare('SELECT * FROM users WHERE email=?').get(email)
    },
    findById(id) {
      return db.prepare('SELECT * FROM users WHERE id=?').get(id)
    },
    findVendor() {
      return db.prepare("SELECT id FROM users WHERE role='vendor'").get()
    },
    findAdmin() {
      return db.prepare("SELECT id FROM users WHERE role='admin'").get()
    },
    create({ id, name, email, passwordHash, role, phone = '' }) {
      db.prepare(
        'INSERT INTO users(id,name,email,password,role,phone) VALUES(?,?,?,?,?,?)',
      ).run(id, name, email, passwordHash, role, phone)
      return this.findById(id)
    },
    list() {
      return db
        .prepare(
          "SELECT id,name,email,role,phone,is_active FROM users ORDER BY CASE role WHEN 'admin' THEN 0 WHEN 'vendor' THEN 1 ELSE 2 END, name COLLATE NOCASE",
        )
        .all()
    },
    updateProfile(id, name, phone) {
      db.prepare('UPDATE users SET name=?,phone=? WHERE id=?').run(
        name,
        phone,
        id,
      )
      return this.findById(id)
    },
    updatePassword(id, passwordHash) {
      db.prepare('UPDATE users SET password=? WHERE id=?').run(passwordHash, id)
    },
    updateAccount(id, { role, isActive }) {
      db.prepare('UPDATE users SET role=?,is_active=? WHERE id=?').run(
        role,
        +isActive,
        id,
      )
      return this.findById(id)
    },
  }
}
export function publicUser({
  id,
  name,
  email,
  role,
  phone = '',
  is_active = 1,
}) {
  return { id, name, email, role, phone, isActive: !!is_active }
}
