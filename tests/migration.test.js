import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createSchema } from '../backend/src/database/schema.js'
import { makeApp } from '../backend/server.js'

test('old two-role schema upgrades preserving order owner and session foreign keys', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sc-migrate-'))
  const path = join(dir, 'legacy.db')
  const old = new DatabaseSync(path)
  old.exec(`PRAGMA foreign_keys=ON;
 CREATE TABLE users(id TEXT PRIMARY KEY,name TEXT NOT NULL,email TEXT NOT NULL UNIQUE,password TEXT NOT NULL,role TEXT NOT NULL CHECK(role IN ('student','vendor')));
 CREATE TABLE sessions(token_hash TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,expires INTEGER NOT NULL);
 CREATE TABLE orders(id TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id),status TEXT,items TEXT,total INTEGER,code TEXT,created TEXT,updated TEXT,eta INTEGER,note TEXT);
 INSERT INTO users VALUES('u1','Original','original@test.invalid','hash','student');
 INSERT INTO sessions VALUES('token','u1',9999999999999);
 INSERT INTO orders VALUES('o1','u1','placed','[]',15,'1234','t','t',5,'');`)
  old.close()
  try {
    const { db } = makeApp({ dbPath: path })
    try {
      assert.equal(
        db.prepare("SELECT name FROM users WHERE id='u1'").get().name,
        'Original',
      )
      assert.equal(
        db
          .prepare(
            "SELECT role FROM users WHERE email='admin@smartcanteen.test'",
          )
          .get().role,
        'admin',
      )
      assert.equal(
        db.prepare("SELECT user_id FROM orders WHERE id='o1'").get().user_id,
        'u1',
      )
      assert.equal(
        db
          .prepare("SELECT user_id FROM sessions WHERE token_hash='token'")
          .get().user_id,
        'u1',
      )
      assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), [])
      createSchema(db)
      assert.equal(
        db.prepare("SELECT COUNT(*) n FROM users WHERE role='admin'").get().n,
        1,
      )
    } finally {
      db.close()
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
