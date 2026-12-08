import express from "express";
import * as controller from "../controller/controller.js";
import * as file from "../controller/file.js";
import { authMiddleware } from "../../../middlewares/auth.middleware.js";
import { permission } from "../../../middlewares/permission.middleware.js";
import { uploader } from "../../../middlewares/uploader.middleware.js";
import { uploadPath } from "../service/file.js";

const router = express.Router();

router.get("/public", controller.getPublic);
router.get("/", authMiddleware, permission("config.read"), controller.get);
router.put("/", authMiddleware, permission("config.update"), uploadPath, uploader.fields([{ name: "auth_picture_file", maxCount: 1 }, { name: "logo_file", maxCount: 1 }]), controller.update);
router.get("/file/:field", file.view);

export default router;
