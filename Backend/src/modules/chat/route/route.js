import express from "express";
import * as controller from "../controller/controller.js";
import * as admin from "../controller/admin.js";
import { authMiddleware } from "../../../middlewares/auth.middleware.js";
import { permission } from "../../../middlewares/permission.middleware.js";
import { optionalAuthMiddleware } from "../../../middlewares/optionalAuth.middleware.js";
import { internalAuthMiddleware } from "../../../middlewares/internalAuth.middleware.js";
import { chatRateLimiter } from "../../../middlewares/rateLimit.middleware.js";

const router = express.Router();

// Publik, widget chat juga muncul di halaman login/register. req.user terisi kalau kebetulan lagi login
router.post("/", chatRateLimiter, optionalAuthMiddleware, controller.send);

// Dipanggil balik oleh n8n, bukan dari browser. caseNumber lewat query karena ada tanda "/" di nilainya
router.get("/case-status", internalAuthMiddleware, controller.caseStatus);
router.get("/my-cases", internalAuthMiddleware, controller.myCases);
router.get("/work-areas", internalAuthMiddleware, controller.workAreas);
router.get("/knowledge", internalAuthMiddleware, controller.knowledge);

// Menu Chatbot pada dashboard
router.get("/admin/knowledge", authMiddleware, permission("chatbot.read"), admin.listKnowledge);
router.post("/admin/knowledge", authMiddleware, permission("chatbot.create"), admin.createKnowledge);
router.put("/admin/knowledge/:id", authMiddleware, permission("chatbot.update"), admin.updateKnowledge);
router.delete("/admin/knowledge/:id", authMiddleware, permission("chatbot.delete"), admin.removeKnowledge);
router.get("/admin/logs", authMiddleware, permission("chatbot.read"), admin.listLogs);
router.delete("/admin/logs/:id", authMiddleware, permission("chatbot.delete"), admin.removeLog);

export default router;
