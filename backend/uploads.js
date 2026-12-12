const fs = require("fs");
const path = require("path");

// Admin yuklagan rasmlar shu papkada saqlanadi
const uploadsDir = path.resolve(__dirname, "..", process.env.UPLOADS_DIR || "database/uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

module.exports = { uploadsDir };
