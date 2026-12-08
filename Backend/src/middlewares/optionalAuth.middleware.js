import jwt from "jsonwebtoken";
import "dotenv/config";
import * as userService from "../modules/user/service/service.js";
import { signAccessToken, setAuthCookie } from "../utils/authToken.util.js";

const JWT_SECRET = process.env.JWT_SECRET;

// Seperti authMiddleware, tapi lanjut sebagai anonymous kalau token nggak ada atau invalid
export const optionalAuthMiddleware = async (req, res, next) => {
  const token = req.cookies.token;
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.type !== "access") return next();

    const user = await userService.getAuth(decoded.id);
    if (user) {
      req.user = user;
      // Ikutan geser idle timeout-nya juga -- lihat catatan di authMiddleware.
      setAuthCookie(res, signAccessToken(decoded.id));
    }
  } catch {
  }

  next();
};
