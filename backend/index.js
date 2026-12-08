const express = require("express");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const app = express();
app.use(express.json());

const users = [];
const products = [
  { id: 1, name: "Klassik ryukzak", price: 240000, category: "Aksessuarlar", stock: 12 },
  { id: 2, name: "Simsiz quloqchin", price: 310000, category: "Elektronika", stock: 8 },
  { id: 3, name: "Termos", price: 95000, category: "Uy-ro'zg'or", stock: 20 }
];
const orders = [];
const PORT = process.env.PORT || 3000;

app.post("/api/auth/register", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: "Ism, email va parol majburiy" });
  }
  const existingUser = users.find((u) => u.email === email);
  if (existingUser) {
    return res.status(409).json({ message: "Bu email allaqachon ro'yxatdan o'tgan" });
  }
  const hashedPassword = await bcrypt.hash(password, 10);
  const newUser = { id: users.length + 1, name, email, password: hashedPassword };
  users.push(newUser);
  return res.status(201).json({
    message: "Ro'yxatdan o'tish muvaffaqiyatli",
    user: { id: newUser.id, name: newUser.name, email: newUser.email },
  });
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: "Email va parol majburiy" });
  }
  const user = users.find((u) => u.email === email);
  if (!user) {
    return res.status(401).json({ message: "Email yoki parol noto'g'ri" });
  }
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return res.status(401).json({ message: "Email yoki parol noto'g'ri" });
  }
  return res.status(200).json({
    message: "Tizimga muvaffaqiyatli kirdingiz",
    user: { id: user.id, name: user.name, email: user.email },
  });
});

app.get("/api/products", (req, res) => {
  return res.status(200).json({ products });
});

app.get("/api/orders", (req, res) => {
  return res.status(200).json({ orders });
});

app.post("/api/orders", (req, res) => {
  const { userId, items } = req.body;
  if (!userId || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: "userId va kamida bitta mahsulot (items) majburiy" });
  }
  const newOrder = { id: orders.length + 1, userId, items, status: "yangi" };
  orders.push(newOrder);
  return res.status(201).json({ message: "Buyurtma yaratildi", order: newOrder });
});

app.listen(PORT, () => {
  console.log(`Server http://localhost:${PORT} da ishlamoqda`);
});
