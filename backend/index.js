const path = require("path");
const express = require("express");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const { uploadsDir } = require("./uploads");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.use("/api/auth", require("./routes/auth"));
app.use("/api/products", require("./routes/products"));
app.use("/api/orders", require("./routes/orders"));
app.use("/api/messages", require("./routes/messages"));
app.use("/api/admin", require("./routes/admin"));
app.use("/api", (req, res) => res.status(404).json({ message: "Bunday API mavjud emas" }));

app.use("/uploads", express.static(uploadsDir, { setHeaders: (res) => res.set("X-Content-Type-Options", "nosniff") }));
// Do'kon sahifalari (/) va admin panel (/admin)
app.use(express.static(path.join(__dirname, "..", "frontend")));

app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  let message = "Serverda xatolik yuz berdi";
  if (status === 413) message = "Fayl juda katta (ko'pi bilan 3 MB)";
  else if (status < 500) message = err.type ? "So'rov noto'g'ri formatda" : err.message;
  return res.status(status).json({ message });
});

app.listen(PORT, (err) => {
  if (err) {
    console.error(err.code === "EADDRINUSE" ? `${PORT}-port band. .env faylida boshqa PORT tanlang` : err);
    process.exit(1);
  }
  console.log(`Server http://localhost:${PORT} da ishlamoqda`);
});
