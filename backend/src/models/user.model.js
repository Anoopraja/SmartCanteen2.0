// User queries stay in this repository layer. Controllers decide how to respond.
export function createUserModel(db) {
  return {
    findByEmail(email) {
      return db.prepare('SELECT * FROM users WHERE email=?').get(email)
    },
    findVendor() {
      return db.prepare("SELECT id FROM users WHERE role='vendor'").get()
    },
    create({ id, name, email, passwordHash, role }) {
      db.prepare('INSERT INTO users VALUES(?,?,?,?,?)').run(
        id,
        name,
        email,
        passwordHash,
        role,
      )
      return { id, name, email, role }
    },
  }
}
export const publicUser = ({ id, name, email, role }) => ({
  id,
  name,
  email,
  role,
})
