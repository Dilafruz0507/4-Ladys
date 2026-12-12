const crypto = require("crypto");
const { db } = require("./db");

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 kun
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

function bearerToken(req) {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  return scheme === "Bearer" && token ? token : null;
}

function createSession(userId) {
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
  const token = crypto.randomBytes(32).toString("hex");
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
    .run(hashToken(token), userId, Date.now() + SESSION_TTL_MS);
  return token;
}

function deleteSession(token) {
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
}

// Parol almashganda boshqa qurilmalardagi sessiyalar yopiladi
function deleteOtherSessions(userId, token) {
  db.prepare("DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?").run(userId, hashToken(token));
}

// Kirgan mijozni qaytaradi, kirmagan bo'lsa null
function currentUser(req) {
  const token = bearerToken(req);
  if (!token) return null;
  return db.prepare(
    `SELECT u.id, u.name, u.email FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`
  ).get(hashToken(token), Date.now()) ?? null;
}

function requireUser(req, res, next) {
  const user = currentUser(req);
  if (!user) return res.status(401).json({ message: "Avval tizimga kiring" });
  req.user = user;
  req.token = bearerToken(req);
  next();
}

module.exports = { bearerToken, currentUser, createSession, deleteSession, deleteOtherSessions, requireUser };
