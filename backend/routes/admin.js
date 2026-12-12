const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { db, withItems, cancelOrder } = require("../db");
const { bearerToken } = require("../auth");
const limiter = require("../limiter");
const { uploadsDir } = require("../uploads");
const { text } = require("../validate");

const TOKEN_TTL_MS = 8 * 60 * 60 * 1000; // 8 soat
const ORDER_STATUSES = ["yangi", "yetkazilmoqda", "yetkazildi", "bekor qilindi"];
const DEFAULT_PASSWORD = "admin123";
const envLogin = process.env.ADMIN_LOGIN || "admin";
const envPassword = process.env.ADMIN_PASSWORD || DEFAULT_PASSWORD;

const router = express.Router();
const sessions = new Map(); // token -> amal qilish muddati

function safeEqual(a, b) {
  const hash = (v) => crypto.createHash("sha256").update(String(v)).digest();
  return crypto.timingSafeEqual(hash(a), hash(b));
}

// partial = true bo'lsa, faqat yuborilgan maydonlar tekshiriladi
function parseProduct(body, partial) {
  const data = {};
  for (const field of ["name", "category"]) {
    if (partial && body[field] === undefined) continue;
    if (typeof body[field] !== "string" || !body[field].trim()) {
      return { error: "Nomi va kategoriya bo'sh bo'lmasligi kerak" };
    }
    data[field] = body[field].trim();
  }
  if (!partial || body.price !== undefined) {
    if (!Number.isSafeInteger(body.price) || body.price <= 0) {
      return { error: "Narx musbat butun son bo'lishi kerak" };
    }
    data.price = body.price;
  }
  if (body.old_price !== undefined) {
    if (body.old_price !== null && !Number.isSafeInteger(body.old_price)) {
      return { error: "Eski narx butun son bo'lishi kerak" };
    }
    data.old_price = body.old_price;
  } else if (!partial) {
    data.old_price = null;
  }
  if (!partial || body.stock !== undefined) {
    if (!Number.isSafeInteger(body.stock) || body.stock < 0) {
      return { error: "Ombordagi soni 0 yoki undan katta butun son bo'lishi kerak" };
    }
    data.stock = body.stock;
  }
  if (body.description !== undefined) {
    if (typeof body.description !== "string") return { error: "Tavsif matn bo'lishi kerak" };
    data.description = body.description.trim();
  } else if (!partial) {
    data.description = "";
  }
  if (body.sizes !== undefined) {
    const sizes = parseSizes(body.sizes);
    if (!sizes) return { error: "O'lchamlarni vergul bilan yozing, masalan: S, M, L" };
    data.sizes = sizes.join(",");
  } else if (!partial) {
    data.sizes = "";
  }
  return { data };
}

const OLD_PRICE_MESSAGE = "Eski narx hozirgi narxdan katta bo'lishi kerak";
const isOldPriceValid = ({ price, old_price: oldPrice }) => oldPrice === null || oldPrice > price;

// "S, M, L" -> ["S", "M", "L"]. Noto'g'ri bo'lsa null qaytaradi.
function parseSizes(value) {
  if (typeof value !== "string") return null;
  const sizes = [...new Set(value.split(",").map((s) => s.trim()).filter(Boolean))];
  return sizes.every((s) => s.length <= 10 && !s.includes("|")) ? sizes : null;
}

// Fayl turi nomiga emas, birinchi baytlariga qarab aniqlanadi
function imageExtension(buffer) {
  if (!Buffer.isBuffer(buffer)) return null;
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "jpg";
  if (buffer.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return "png";
  if (buffer.toString("latin1", 0, 4) === "RIFF" && buffer.toString("latin1", 8, 12) === "WEBP") return "webp";
  return null;
}

// Faqat admin yuklagan rasmlar o'chiriladi, tayyor img/ rasmlari qoladi
function removeUpload(image) {
  if (image?.startsWith("uploads/")) fs.rmSync(path.join(uploadsDir, path.basename(image)), { force: true });
}

const findProduct = (id) => db.prepare("SELECT * FROM products WHERE id = ?").get(Number(id));

// Panelda almashtirilgan hisob bo'lsa o'sha, bo'lmasa .env dagisi ishlatiladi
const savedAccount = () => db.prepare("SELECT login, password_hash FROM admin_account WHERE id = 1").get();

async function checkPassword(password) {
  if (typeof password !== "string") return false;
  const account = savedAccount();
  return account ? bcrypt.compare(password, account.password_hash) : safeEqual(password, envPassword);
}

router.post("/login", limiter(10, { failuresOnly: true }), async (req, res) => {
  const { login, password } = req.body ?? {};
  if (!login || !password) {
    return res.status(400).json({ message: "Login va parol majburiy" });
  }
  const loginOk = safeEqual(login, savedAccount()?.login ?? envLogin);
  const passwordOk = await checkPassword(password);
  if (!loginOk || !passwordOk) {
    return res.status(401).json({ message: "Login yoki parol noto'g'ri" });
  }
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, Date.now() + TOKEN_TTL_MS);
  return res.status(200).json({ message: "Xush kelibsiz", token });
});

// Quyidagi barcha endpointlar token talab qiladi
router.use((req, res, next) => {
  const token = bearerToken(req);
  const expiresAt = sessions.get(token);
  if (!expiresAt || expiresAt < Date.now()) {
    sessions.delete(token);
    return res.status(401).json({ message: "Avval admin sifatida kiring" });
  }
  req.adminToken = token;
  next();
});

router.post("/logout", (req, res) => {
  sessions.delete(req.adminToken);
  return res.status(200).json({ message: "Tizimdan chiqdingiz" });
});

router.get("/account", (req, res) => {
  const account = savedAccount();
  return res.status(200).json({
    login: account?.login ?? envLogin,
    isDefaultPassword: !account && envPassword === DEFAULT_PASSWORD,
  });
});

router.put("/account", async (req, res) => {
  const login = text(req.body?.login);
  const { currentPassword, newPassword } = req.body ?? {};
  if (!login) return res.status(400).json({ message: "Login majburiy" });
  if (typeof newPassword !== "string" || newPassword.length < 8) {
    return res.status(400).json({ message: "Yangi parol kamida 8 ta belgidan iborat bo'lishi kerak" });
  }
  if (!(await checkPassword(currentPassword))) {
    return res.status(400).json({ message: "Joriy parol noto'g'ri" });
  }
  db.prepare(
    `INSERT INTO admin_account (id, login, password_hash) VALUES (1, ?, ?)
     ON CONFLICT (id) DO UPDATE SET login = excluded.login, password_hash = excluded.password_hash`
  ).run(login, await bcrypt.hash(newPassword, 10));
  // Boshqa qurilmalardagi admin sessiyalari yopiladi
  for (const token of sessions.keys()) if (token !== req.adminToken) sessions.delete(token);
  return res.status(200).json({ message: "Login va parol almashtirildi" });
});

router.get("/stats", (req, res) => {
  const stats = db.prepare(
    `SELECT (SELECT COUNT(*) FROM users) AS users,
            (SELECT COUNT(*) FROM products) AS products,
            (SELECT COUNT(*) FROM orders) AS orders,
            (SELECT COUNT(*) FROM messages) AS messages,
            (SELECT COALESCE(SUM(stock), 0) FROM products) AS totalStock`
  ).get();
  return res.status(200).json({ stats });
});

router.get("/users", (req, res) => {
  return res.status(200).json({ users: db.prepare("SELECT id, name, email FROM users ORDER BY id").all() });
});

router.delete("/users/:id", (req, res) => {
  const { changes } = db.prepare("DELETE FROM users WHERE id = ?").run(Number(req.params.id));
  if (changes === 0) return res.status(404).json({ message: "Foydalanuvchi topilmadi" });
  return res.status(200).json({ message: "Foydalanuvchi o'chirildi" });
});

router.post("/products", (req, res) => {
  const { data, error } = parseProduct(req.body ?? {}, false);
  if (error) return res.status(400).json({ message: error });
  if (!isOldPriceValid(data)) return res.status(400).json({ message: OLD_PRICE_MESSAGE });
  const { lastInsertRowid } = db.prepare("INSERT INTO products (name, category, price, stock, description, sizes, old_price) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(data.name, data.category, data.price, data.stock, data.description, data.sizes, data.old_price);
  return res.status(201).json({ message: "Mahsulot qo'shildi", product: findProduct(lastInsertRowid) });
});

router.put("/products/:id", (req, res) => {
  const current = findProduct(req.params.id);
  if (!current) return res.status(404).json({ message: "Mahsulot topilmadi" });
  const { data, error } = parseProduct(req.body ?? {}, true);
  if (error) return res.status(400).json({ message: error });
  const next = { ...current, ...data };
  if (!isOldPriceValid(next)) return res.status(400).json({ message: OLD_PRICE_MESSAGE });
  db.prepare("UPDATE products SET name = ?, category = ?, price = ?, stock = ?, description = ?, sizes = ?, old_price = ? WHERE id = ?")
    .run(next.name, next.category, next.price, next.stock, next.description, next.sizes, next.old_price, current.id);
  return res.status(200).json({ message: "Mahsulot yangilandi", product: findProduct(current.id) });
});

router.delete("/products/:id", (req, res) => {
  const product = findProduct(req.params.id);
  if (!product) return res.status(404).json({ message: "Mahsulot topilmadi" });
  db.prepare("DELETE FROM products WHERE id = ?").run(product.id);
  removeUpload(product.image);
  return res.status(200).json({ message: "Mahsulot o'chirildi" });
});

// Rasm so'rov tanasida fayl ko'rinishida yuboriladi
router.put("/products/:id/image", express.raw({ type: "image/*", limit: "3mb" }), (req, res) => {
  const product = findProduct(req.params.id);
  if (!product) return res.status(404).json({ message: "Mahsulot topilmadi" });
  const extension = imageExtension(req.body);
  if (!extension) return res.status(400).json({ message: "Faqat JPG, PNG yoki WEBP rasm yuklash mumkin" });
  const fileName = `${crypto.randomUUID()}.${extension}`;
  fs.writeFileSync(path.join(uploadsDir, fileName), req.body);
  db.prepare("UPDATE products SET image = ? WHERE id = ?").run(`uploads/${fileName}`, product.id);
  removeUpload(product.image);
  return res.status(200).json({ message: "Rasm yuklandi", product: findProduct(product.id) });
});

router.get("/reviews", (req, res) => {
  const reviews = db.prepare(
    `SELECT r.id, p.name AS product, u.name AS customer, r.rating, r.comment
     FROM reviews r JOIN products p ON p.id = r.product_id JOIN users u ON u.id = r.user_id ORDER BY r.id DESC`
  ).all();
  return res.status(200).json({ reviews });
});

router.delete("/reviews/:id", (req, res) => {
  const { changes } = db.prepare("DELETE FROM reviews WHERE id = ?").run(Number(req.params.id));
  if (changes === 0) return res.status(404).json({ message: "Sharh topilmadi" });
  return res.status(200).json({ message: "Sharh o'chirildi" });
});

router.get("/messages", (req, res) => {
  const messages = db.prepare("SELECT id, name, email, message, created_at AS createdAt FROM messages ORDER BY id DESC").all();
  return res.status(200).json({ messages });
});

router.delete("/messages/:id", (req, res) => {
  const { changes } = db.prepare("DELETE FROM messages WHERE id = ?").run(Number(req.params.id));
  if (changes === 0) return res.status(404).json({ message: "Xabar topilmadi" });
  return res.status(200).json({ message: "Xabar o'chirildi" });
});

router.get("/orders", (req, res) => {
  const orders = db.prepare(
    `SELECT o.id, u.name AS customer, o.phone, o.address, o.total, o.status, o.created_at AS createdAt
     FROM orders o LEFT JOIN users u ON u.id = o.user_id ORDER BY o.id DESC`
  ).all();
  return res.status(200).json({ orders: withItems(orders) });
});

router.put("/orders/:id", (req, res) => {
  const status = req.body?.status;
  if (!ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ message: "Buyurtma holati noto'g'ri" });
  }
  const order = db.prepare("SELECT id, status FROM orders WHERE id = ?").get(Number(req.params.id));
  if (!order) return res.status(404).json({ message: "Buyurtma topilmadi" });
  if (order.status === "bekor qilindi") {
    return res.status(409).json({ message: "Bekor qilingan buyurtmani o'zgartirib bo'lmaydi" });
  }
  if (status === "bekor qilindi") cancelOrder(order.id);
  else db.prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, order.id);
  return res.status(200).json({ message: "Buyurtma holati yangilandi" });
});

module.exports = router;
