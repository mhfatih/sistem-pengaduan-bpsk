import express from "express";
import * as controller from "../controller/controller.js";
import { authMiddleware } from "../../../middlewares/auth.middleware.js";
import { permission } from "../../../middlewares/permission.middleware.js";

const router = express.Router();

router.get("/", authMiddleware, permission("cities.read"), controller.getAll);
router.get("/options", authMiddleware, controller.getOptions);
router.get("/:id", authMiddleware, permission("cities.read"), controller.getById);
router.post("/", authMiddleware, permission("cities.create"), controller.create);
router.put("/:id", authMiddleware, permission("cities.update"), controller.update);
router.delete("/:id", authMiddleware, permission("cities.delete"), controller.remove);

export default router;
