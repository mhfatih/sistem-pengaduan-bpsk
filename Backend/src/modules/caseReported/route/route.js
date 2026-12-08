import express from "express";
import * as controller from "../controller/controller.js";
import { authMiddleware } from "../../../middlewares/auth.middleware.js";
import { permission } from "../../../middlewares/permission.middleware.js";

const router = express.Router();

router.get("/", authMiddleware, permission("cases.read"), controller.getAll);
router.put("/:case_id/bulk", authMiddleware, permission("cases.create"), controller.assignRelations);
router.get("/:id", authMiddleware, permission("cases.read"), controller.getById);
router.post("/", authMiddleware, permission("cases.create"), controller.create);
router.put("/:id", authMiddleware, permission("cases.update"), controller.update);
router.delete("/:id", authMiddleware, permission("cases.delete"), controller.remove);

export default router;
