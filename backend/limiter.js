const WINDOW_MS = 15 * 60 * 1000; // 15 daqiqa

// Bir IP manzildan 15 daqiqada max tadan ko'p so'rovni to'sadi.
// failuresOnly = true bo'lsa, faqat 401 bilan tugagan urinishlar hisoblanadi.
module.exports = function limiter(max, { failuresOnly = false } = {}) {
  const hits = new Map(); // ip -> { count, resetAt }
  return (req, res, next) => {
    const now = Date.now();
    for (const [ip, hit] of hits) if (hit.resetAt < now) hits.delete(ip);
    const hit = hits.get(req.ip) ?? { count: 0, resetAt: now + WINDOW_MS };
    if (hit.count >= max) {
      return res.status(429).json({ message: "Urinishlar juda ko'p. 15 daqiqadan keyin qayta urinib ko'ring" });
    }
    hit.count++;
    hits.set(req.ip, hit);
    if (failuresOnly) {
      res.on("finish", () => {
        if (res.statusCode !== 401) hit.count--;
      });
    }
    next();
  };
};
