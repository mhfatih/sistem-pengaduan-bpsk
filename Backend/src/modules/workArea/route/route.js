import express from "express";
import * as controller from "../controller/controller.js";
import { authMiddleware } from "../../../middlewares/auth.middleware.js";
import { permission } from "../../../middlewares/permission.middleware.js";

const router = express.Router();

router.get("/", authMiddleware, permission("work_areas.read"), controller.getAll);
router.get("/public", controller.getAllPublic);
router.get("/options", authMiddleware, controller.getOptions);
router.get("/utils/resolve-map-link", authMiddleware, permission("work_areas.update"), controller.resolveMapLink);
router.get("/:id", authMiddleware, permission("work_areas.read"), controller.getById);
router.post("/", authMiddleware, permission("work_areas.create"), controller.create);
router.put("/:id", authMiddleware, permission("work_areas.update"), controller.update);
router.delete("/:id", authMiddleware, permission("work_areas.delete"), controller.remove);

export default router;
