const express = require("express");
const { db, transaction, withItems, cancelOrder } = require("../db");
const { requireUser } = require("../auth");

const router = express.Router();
router.use(requireUser);

const ORDER_COLUMNS = "id, phone, address, total, status, created_at AS createdAt";

function orderError(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

router.get("/", (req, res) => {
  const orders = db.prepare(`SELECT ${ORDER_COLUMNS} FROM orders WHERE user_id = ? ORDER BY id DESC`).all(req.user.id);
  return res.status(200).json({ orders: withItems(orders) });
});

// Narx mijozdan olinmaydi, bazadan o'qiladi
router.post("/", (req, res) => {
  const { items, phone, address } = req.body ?? {};
  if (!Array.isArray(items) || items.length === 0) {
    throw orderError("Kamida bitta mahsulot (items) majburiy");
  }
  if (!items.every((i) => Number.isSafeInteger(i?.productId) && Number.isSafeInteger(i.quantity) && i.quantity > 0)) {
    throw orderError("Mahsulot yoki uning soni noto'g'ri");
  }
  if (typeof phone !== "string" || !/^\+?[\d\s()-]{9,20}$/.test(phone.trim())) {
    throw orderError("Telefon raqami noto'g'ri");
  }
  if (typeof address !== "string" || !address.trim()) {
    throw orderError("Manzil majburiy");
  }

  const orderId = transaction(() => {
    const lines = items.map(({ productId, quantity, size }) => {
      const product = db.prepare("SELECT * FROM products WHERE id = ?").get(productId);
      if (!product) throw orderError("Savatdagi mahsulot endi mavjud emas", 409);
      if (product.sizes ? !product.sizes.split(",").includes(size) : size) {
        throw orderError(`"${product.name}" uchun o'lcham noto'g'ri tanlangan`);
      }
      const { changes } = db.prepare("UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?")
        .run(quantity, productId, quantity);
      if (changes === 0) throw orderError(`"${product.name}" omborda yetarli emas`, 409);
      return { product, quantity, size: size || null };
    });
    const total = lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0);
    const { lastInsertRowid } = db.prepare("INSERT INTO orders (user_id, phone, address, total) VALUES (?, ?, ?, ?)")
      .run(req.user.id, phone.trim(), address.trim(), total);
    const insertItem = db.prepare(
      "INSERT INTO order_items (order_id, product_id, name, price, quantity, size) VALUES (?, ?, ?, ?, ?, ?)"
    );
    for (const { product, quantity, size } of lines) {
      insertItem.run(lastInsertRowid, product.id, product.name, product.price, quantity, size);
    }
    return lastInsertRowid;
  });

  const order = db.prepare(`SELECT ${ORDER_COLUMNS} FROM orders WHERE id = ?`).get(orderId);
  return res.status(201).json({ message: "Buyurtma yaratildi", order: withItems([order])[0] });
});

// Mijoz faqat hali jo'natilmagan buyurtmasini bekor qila oladi
router.post("/:id/cancel", (req, res) => {
  const order = db.prepare("SELECT id, status FROM orders WHERE id = ? AND user_id = ?")
    .get(Number(req.params.id), req.user.id);
  if (!order) throw orderError("Buyurtma topilmadi", 404);
  if (order.status !== "yangi") throw orderError("Bu buyurtmani endi bekor qilib bo'lmaydi", 409);
  cancelOrder(order.id);
  return res.status(200).json({ message: "Buyurtma bekor qilindi" });
});

module.exports = router;
