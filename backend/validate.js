const text = (value) => (typeof value === "string" ? value.trim() : "");
const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const isPassword = (value) => typeof value === "string" && value.length >= 6;
const PASSWORD_MESSAGE = "Parol kamida 6 ta belgidan iborat bo'lishi kerak";

module.exports = { text, isEmail, isPassword, PASSWORD_MESSAGE };
