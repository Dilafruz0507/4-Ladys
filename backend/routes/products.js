const express = require("express");
const { db } = require("../db");
const { currentUser, requireUser } = require("../auth");
const { text } = require("../validate");

const router = express.Router();

const PRODUCTS = `
  SELECT p.*,
         (SELECT ROUND(AVG(rating), 1) FROM reviews WHERE product_id = p.id) AS rating,
         (SELECT COUNT(*) FROM reviews WHERE product_id = p.id) AS reviewCount
  FROM products p`;

const findProduct = (id) => db.prepare(`${PRODUCTS} WHERE p.id = ?`).get(Number(id));

// Sharhni faqat mahsulotni olgan (buyurtmasi yetkazilgan) mijoz yoza oladi
function hasReceived(userId, productId) {
  return db.prepare(
    `SELECT 1 FROM orders o JOIN order_items i ON i.order_id = o.id
     WHERE o.user_id = ? AND i.product_id = ? AND o.status = 'yetkazildi' LIMIT 1`
  ).get(userId, productId) !== undefined;
}

router.get("/", (req, res) => {
  return res.status(200).json({ products: db.prepare(`${PRODUCTS} ORDER BY p.id`).all() });
});

router.get("/:id", (req, res) => {
  const product = findProduct(req.params.id);
  if (!product) return res.status(404).json({ message: "Mahsulot topilmadi" });
  return res.status(200).json({ product });
});

router.get("/:id/reviews", (req, res) => {
  const productId = Number(req.params.id);
  const reviews = db.prepare(
    `SELECT r.id, u.name, r.rating, r.comment, r.created_at AS createdAt
     FROM reviews r JOIN users u ON u.id = r.user_id WHERE r.product_id = ? ORDER BY r.id DESC`
  ).all(productId);
  const user = currentUser(req);
  return res.status(200).json({
    // Boshqalarga mijozning faqat ismi ko'rinadi, familiyasi emas
    reviews: reviews.map((r) => ({ ...r, name: r.name.split(/\s+/)[0] })),
    canReview: user !== null && hasReceived(user.id, productId),
  });
});

router.post("/:id/reviews", requireUser, (req, res) => {
  const product = findProduct(req.params.id);
  if (!product) return res.status(404).json({ message: "Mahsulot topilmadi" });
  if (!hasReceived(req.user.id, product.id)) {
    return res.status(403).json({ message: "Sharhni faqat shu mahsulotni olgan mijozlar yoza oladi" });
  }
  const rating = req.body?.rating;
  const comment = text(req.body?.comment);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ message: "Bahoni 1 dan 5 gacha tanlang" });
  }
  if (comment.length > 1000) return res.status(400).json({ message: "Sharh juda uzun (ko'pi bilan 1000 ta belgi)" });
  db.prepare(
    `INSERT INTO reviews (product_id, user_id, rating, comment) VALUES (?, ?, ?, ?)
     ON CONFLICT (product_id, user_id) DO UPDATE
     SET rating = excluded.rating, comment = excluded.comment, created_at = CURRENT_TIMESTAMP`
  ).run(product.id, req.user.id, rating, comment);
  return res.status(201).json({ message: "Sharhingiz uchun rahmat" });
});

module.exports = router;
