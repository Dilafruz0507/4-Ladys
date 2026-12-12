// Admin paroli unutilganda: node backend/reset-admin.js
// Panelda qo'yilgan login va parolni o'chiradi, shundan keyin .env dagilari ishlaydi.
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env"), quiet: true });
const { db } = require("./db");

db.prepare("DELETE FROM admin_account").run();
console.log("Tayyor. Endi .env faylidagi ADMIN_LOGIN va ADMIN_PASSWORD bilan kiring.");
