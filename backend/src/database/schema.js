export function createSchema(db) {
  db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT NOT NULL,email TEXT NOT NULL UNIQUE,password TEXT NOT NULL,role TEXT NOT NULL CHECK(role IN ('student','vendor')));
 CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS menu(id TEXT PRIMARY KEY,name TEXT NOT NULL,category TEXT NOT NULL,description TEXT NOT NULL,price INTEGER NOT NULL CHECK(price>0),emoji TEXT NOT NULL,color TEXT NOT NULL,minutes INTEGER NOT NULL,available INTEGER NOT NULL DEFAULT 1);
 CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),status TEXT NOT NULL CHECK(status IN ('placed','preparing','ready','collected','cancelled')),items TEXT NOT NULL,total INTEGER NOT NULL,code TEXT NOT NULL,created TEXT NOT NULL,updated TEXT NOT NULL,eta INTEGER NOT NULL,note TEXT NOT NULL DEFAULT '');
 CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id,created);
 CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status,created);`)
}
