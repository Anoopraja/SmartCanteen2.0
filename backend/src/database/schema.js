const USER_COLUMNS = `(
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('student','vendor','admin')),
  phone TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1 CHECK(is_active IN (0,1))
)`

// Upgrade the original two-role database in place, preserving user IDs, sessions and orders.
function migrateUsers(db) {
  const old = db
    .prepare(
      "SELECT sql FROM sqlite_master WHERE type='table' AND name='users'",
    )
    .get()
  if (!old || old.sql.includes("'admin'")) return
  db.exec('PRAGMA foreign_keys=OFF')
  try {
    db.exec('BEGIN IMMEDIATE')
    db.exec(`CREATE TABLE users_next ${USER_COLUMNS};
      INSERT INTO users_next(id,name,email,password,role) SELECT id,name,email,password,role FROM users;
      DROP TABLE users;
      ALTER TABLE users_next RENAME TO users;`)
    if (db.prepare('PRAGMA foreign_key_check').all().length)
      throw new Error('User schema migration violated foreign keys')
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  } finally {
    db.exec('PRAGMA foreign_keys=ON')
  }
}

export function createSchema(db) {
  db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;')
  db.exec(`CREATE TABLE IF NOT EXISTS users ${USER_COLUMNS}`)
  migrateUsers(db)
  db.exec(`CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS menu(id TEXT PRIMARY KEY,name TEXT NOT NULL,category TEXT NOT NULL,description TEXT NOT NULL,price INTEGER NOT NULL CHECK(price>0),emoji TEXT NOT NULL,color TEXT NOT NULL,minutes INTEGER NOT NULL,available INTEGER NOT NULL DEFAULT 1);
 CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),status TEXT NOT NULL CHECK(status IN ('placed','preparing','ready','collected','cancelled')),items TEXT NOT NULL,total INTEGER NOT NULL,code TEXT NOT NULL,created TEXT NOT NULL,updated TEXT NOT NULL,eta INTEGER NOT NULL,note TEXT NOT NULL DEFAULT '');
 CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id,created);
 CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status,created);`)
}
