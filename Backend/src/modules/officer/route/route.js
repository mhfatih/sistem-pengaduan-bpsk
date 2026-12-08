import express from "express";
import * as controller from "../controller/controller.js";
import { authMiddleware } from "../../../middlewares/auth.middleware.js";
import { permission } from "../../../middlewares/permission.middleware.js";

const router = express.Router();

router.get("/", authMiddleware, permission("officers.read"), controller.getAll);
// Dipakai dropdown pada form sidang -- cukup izin mengubah sidang.
router.get("/options", authMiddleware, permission("courts.update"), controller.getOptions);
router.get("/:id", authMiddleware, permission("officers.read"), controller.getById);
router.post("/", authMiddleware, permission("officers.create"), controller.create);
router.put("/:id", authMiddleware, permission("officers.update"), controller.update);
router.delete("/:id", authMiddleware, permission("officers.delete"), controller.remove);

export default router;
