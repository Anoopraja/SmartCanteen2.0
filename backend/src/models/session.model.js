export function createSessionModel(db) {
  return {
    removeExpired(at) {
      db.prepare('DELETE FROM sessions WHERE expires<=?').run(at)
    },
    remove(tokenHash) {
      db.prepare('DELETE FROM sessions WHERE token_hash=?').run(tokenHash)
    },
    removeForUser(userId) {
      db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId)
    },
    removeOtherSessions(userId, currentHash) {
      db.prepare('DELETE FROM sessions WHERE user_id=? AND token_hash<>?').run(
        userId,
        currentHash,
      )
    },
    create({ tokenHash, userId, expires }) {
      db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(
        tokenHash,
        userId,
        expires,
      )
    },
    findUser(tokenHash, at) {
      return db
        .prepare(
          'SELECT u.* FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token_hash=? AND s.expires>? AND u.is_active=1',
        )
        .get(tokenHash, at)
    },
  }
}
