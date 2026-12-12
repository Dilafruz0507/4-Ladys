const express = require("express");
const bcrypt = require("bcryptjs");
const { db } = require("../db");
const { createSession, deleteSession, deleteOtherSessions, requireUser } = require("../auth");
const limiter = require("../limiter");
const { text, isEmail, isPassword, PASSWORD_MESSAGE } = require("../validate");

const router = express.Router();

router.post("/register", async (req, res) => {
  const name = text(req.body?.name);
  const email = text(req.body?.email).toLowerCase();
  const password = req.body?.password;
  if (!name || !email || !password) {
    return res.status(400).json({ message: "Ism, email va parol majburiy" });
  }
  if (!isEmail(email)) {
    return res.status(400).json({ message: "Email noto'g'ri kiritilgan" });
  }
  if (!isPassword(password)) {
    return res.status(400).json({ message: PASSWORD_MESSAGE });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const result = db.prepare(
    "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?) ON CONFLICT (email) DO NOTHING"
  ).run(name, email, passwordHash);
  if (result.changes === 0) {
    return res.status(409).json({ message: "Bu email allaqachon ro'yxatdan o'tgan" });
  }
  const user = { id: result.lastInsertRowid, name, email };
  return res.status(201).json({
    message: "Ro'yxatdan o'tish muvaffaqiyatli",
    user,
    token: createSession(user.id),
  });
});

router.post("/login", limiter(10, { failuresOnly: true }), async (req, res) => {
  const email = text(req.body?.email).toLowerCase();
  const password = req.body?.password;
  if (!email || typeof password !== "string" || !password) {
    return res.status(400).json({ message: "Email va parol majburiy" });
  }
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ message: "Email yoki parol noto'g'ri" });
  }
  return res.status(200).json({
    message: "Tizimga muvaffaqiyatli kirdingiz",
    user: { id: user.id, name: user.name, email: user.email },
    token: createSession(user.id),
  });
});

router.post("/logout", requireUser, (req, res) => {
  deleteSession(req.token);
  return res.status(200).json({ message: "Tizimdan chiqdingiz" });
});

router.get("/me", requireUser, (req, res) => {
  return res.status(200).json({ user: req.user });
});

router.put("/me", requireUser, (req, res) => {
  const name = text(req.body?.name);
  if (!name) return res.status(400).json({ message: "Ism majburiy" });
  db.prepare("UPDATE users SET name = ? WHERE id = ?").run(name, req.user.id);
  return res.status(200).json({ message: "Ma'lumotlar saqlandi", user: { ...req.user, name } });
});

router.put("/password", requireUser, async (req, res) => {
  const { currentPassword, newPassword } = req.body ?? {};
  if (!isPassword(newPassword)) return res.status(400).json({ message: PASSWORD_MESSAGE });
  const { password_hash: currentHash } = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(req.user.id);
  if (typeof currentPassword !== "string" || !(await bcrypt.compare(currentPassword, currentHash))) {
    return res.status(400).json({ message: "Joriy parol noto'g'ri" });
  }
  const newHash = await bcrypt.hash(newPassword, 10);
  db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(newHash, req.user.id);
  deleteOtherSessions(req.user.id, req.token);
  return res.status(200).json({ message: "Parol almashtirildi" });
});

module.exports = router;
