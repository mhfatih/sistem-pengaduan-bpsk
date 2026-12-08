import "dotenv/config";

// Khusus endpoint server-to-server (dari n8n), dicek pakai shared secret di header
export const internalAuthMiddleware = (req, res, next) => {
  const key = req.headers["x-internal-key"];
  const expected = process.env.N8N_INTERNAL_API_KEY;

  if (!expected || key !== expected) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  next();
};
