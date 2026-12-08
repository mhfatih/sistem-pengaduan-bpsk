import express from "express";
import * as controller from "../controller/controller.js";
import { authMiddleware } from "../../../middlewares/auth.middleware.js";
import { loginRateLimiter, captchaRateLimiter } from "../../../middlewares/rateLimit.middleware.js";

const router = express.Router();

router.post("/register", controller.register);
router.post("/verify-otp", controller.verifyOtp);
router.post("/resend-otp", controller.resendOtp);
router.get("/captcha", captchaRateLimiter, controller.getCaptcha);
router.post("/login", loginRateLimiter, controller.login);
router.get("/google/config", controller.googleConfig);
router.post("/google", loginRateLimiter, controller.googleLogin);
router.post("/logout", controller.logout);
router.put("/change-password", authMiddleware, controller.changePassword);
router.post("/change-email/request", authMiddleware, controller.requestEmailChange);
router.post("/change-email/confirm", authMiddleware, controller.confirmEmailChange);
router.post("/forgot-password", controller.forgotPassword);
router.post("/reset-password", controller.resetPassword);

export default router;
