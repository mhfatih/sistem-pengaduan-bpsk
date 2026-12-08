import express from "express";
import * as controller from "../controller/controller.js";
import { authMiddleware } from "../../../middlewares/auth.middleware.js";
import { permission } from "../../../middlewares/permission.middleware.js";
import { uploader } from "../../../middlewares/uploader.middleware.js";

const router = express.Router();

router.get("/", authMiddleware, permission("courts.read"), controller.getAll);
// Berkas berita acara: folder penyimpanan per sidang, privat (tanpa URL publik).
const minutesPath = (req, res, next) => {
  req.uploadPath = `courts/${req.params.id}`;
  req.uploadType = "authenticated";
  next();
};

router.get("/:id/file/minutes", authMiddleware, permission("courts.read"), controller.viewMinutes);
router.put("/:id/minutes", authMiddleware, permission("courts.update"), minutesPath, uploader.fields([{ name: "minutes_file", maxCount: 1 }]), controller.uploadMinutes);
router.get("/:id/summons", authMiddleware, permission("courts.update"), controller.downloadSummons);
router.get("/:id", authMiddleware, permission("courts.read"), controller.getById);
router.post("/", authMiddleware, permission("courts.create"), controller.create);
router.put("/:id", authMiddleware, permission("courts.update"), controller.update);
router.put("/:id/schedule", authMiddleware, permission("courts.update"), controller.schedule);
router.put("/:id/result", authMiddleware, permission("courts.update"), controller.result);
router.delete("/:id", authMiddleware, permission("courts.delete"), controller.remove);

export default router;
