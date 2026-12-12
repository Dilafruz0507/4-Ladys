const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");

const root = path.join(__dirname, "..");
const readSql = (name) => fs.readFileSync(path.join(root, "database", name), "utf8");

const db = new DatabaseSync(path.resolve(root, process.env.DB_FILE || "database/shop.db"));
db.exec("PRAGMA foreign_keys = ON");
db.exec(readSql("schema.sql"));

// Xato bo'lsa, fn ichidagi barcha o'zgarishlar bekor qilinadi. fn sinxron bo'lishi shart.
function transaction(fn) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

// user_version: 0 = yangi baza, 4 = chegirma ustuni yo'q baza, 5 = hozirgi
const { user_version: version } = db.prepare("PRAGMA user_version").get();
if (version > 0 && version < 4) {
  throw new Error("database/shop.db juda eski. Uni boshqa joyga ko'chiring, yangi baza o'zi yaratiladi.");
}
if (version < 5) {
  transaction(() => {
    if (version === 0) db.exec(readSql("seed.sql"));
    else db.exec("ALTER TABLE products ADD COLUMN old_price INTEGER");
    db.exec("PRAGMA user_version = 5");
  });
}

// Buyurtmalarga ularning mahsulotlarini biriktiradi
function withItems(orders) {
  const items = db.prepare(
    "SELECT product_id AS productId, name, price, quantity, size FROM order_items WHERE order_id = ? ORDER BY id"
  );
  return orders.map((order) => ({ ...order, items: items.all(order.id) }));
}

// Buyurtmani bekor qiladi va mahsulotlarni omborga qaytaradi
function cancelOrder(orderId) {
  transaction(() => {
    db.prepare("UPDATE orders SET status = 'bekor qilindi' WHERE id = ?").run(orderId);
    const restock = db.prepare("UPDATE products SET stock = stock + ? WHERE id = ?");
    for (const item of withItems([{ id: orderId }])[0].items) {
      if (item.productId !== null) restock.run(item.quantity, item.productId);
    }
  });
}

module.exports = { db, transaction, withItems, cancelOrder };
