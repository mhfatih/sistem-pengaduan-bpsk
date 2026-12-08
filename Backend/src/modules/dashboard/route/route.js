import express from "express";
import * as controller from "../controller/controller.js";
import { authMiddleware } from "../../../middlewares/auth.middleware.js";
import { permission } from "../../../middlewares/permission.middleware.js";
import { streamDashboard } from "../../../utils/dashboardEvents.js";

const router = express.Router();

router.get("/summary", authMiddleware, permission("cases.read"), controller.getSummary);
router.get("/stream", authMiddleware, permission("cases.read"), streamDashboard);

export default router;
