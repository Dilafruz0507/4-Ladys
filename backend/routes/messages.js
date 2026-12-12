const express = require("express");
const { db } = require("../db");
const limiter = require("../limiter");
const { text, isEmail } = require("../validate");

const router = express.Router();

router.post("/", limiter(5), (req, res) => {
  const name = text(req.body?.name);
  const email = text(req.body?.email);
  const message = text(req.body?.message);
  if (!name || !message) return res.status(400).json({ message: "Ism va xabar majburiy" });
  if (!isEmail(email)) return res.status(400).json({ message: "Email noto'g'ri kiritilgan" });
  if (name.length > 100 || message.length > 2000) {
    return res.status(400).json({ message: "Xabar juda uzun (ko'pi bilan 2000 ta belgi)" });
  }
  db.prepare("INSERT INTO messages (name, email, message) VALUES (?, ?, ?)").run(name, email, message);
  return res.status(201).json({ message: "Xabaringiz yuborildi" });
});

module.exports = router;
