CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Tokenning o'zi emas, faqat SHA-256 xeshi saqlanadi
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  name     TEXT NOT NULL,
  category TEXT NOT NULL,
  price    INTEGER NOT NULL CHECK (price > 0),
  old_price INTEGER, -- chegirmadan oldingi narx; NULL = chegirma yo'q
  stock    INTEGER NOT NULL CHECK (stock >= 0),
  description TEXT NOT NULL DEFAULT '',
  sizes    TEXT NOT NULL DEFAULT '', -- vergul bilan: 'S,M,L'; bo'sh = o'lchamsiz
  image    TEXT -- 'img/...' (tayyor rasm) yoki 'uploads/...' (admin yuklagan)
);

CREATE TABLE IF NOT EXISTS orders (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  phone      TEXT NOT NULL,
  address    TEXT NOT NULL,
  total      INTEGER NOT NULL,
  status     TEXT NOT NULL DEFAULT 'yangi'
             CHECK (status IN ('yangi', 'yetkazilmoqda', 'yetkazildi', 'bekor qilindi')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Nomi va narxi buyurtma paytidagi holatda saqlanadi: mahsulot keyin o'zgarsa ham tarix buzilmaydi
CREATE TABLE IF NOT EXISTS order_items (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id   INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  name       TEXT NOT NULL,
  price      INTEGER NOT NULL,
  quantity   INTEGER NOT NULL CHECK (quantity > 0),
  size       TEXT
);

-- Bir mijoz bitta mahsulotga bitta sharh yozadi
CREATE TABLE IF NOT EXISTS reviews (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating     INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment    TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (product_id, user_id)
);

-- Admin panelda almashtirilgan login va parol. Bo'sh bo'lsa, .env dagi qiymatlar ishlaydi.
CREATE TABLE IF NOT EXISTS admin_account (
  id            INTEGER PRIMARY KEY CHECK (id = 1),
  login         TEXT NOT NULL,
  password_hash TEXT NOT NULL
);

-- "Aloqa" sahifasidan kelgan xabarlar
CREATE TABLE IF NOT EXISTS messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,
  message    TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
