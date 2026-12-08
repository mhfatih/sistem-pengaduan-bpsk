import express from "express";
import * as controller from "../controller/controller.js";
import * as file from "../controller/file.js";
import { authMiddleware } from "../../../middlewares/auth.middleware.js";
import { permission } from "../../../middlewares/permission.middleware.js";
import { uploader } from "../../../middlewares/uploader.middleware.js";
import { uploadPath } from "../service/file.js";

const router = express.Router();

router.get("/", authMiddleware, permission("cases.read"), controller.getAll);
router.get("/public/stats", controller.getPublicStats);
// Laporan rekap pengaduan (CSV): hanya untuk yang berhak mengelola pengaduan (admin). Harus di atas "/:id".
router.get("/report", authMiddleware, permission("cases.update"), controller.exportReport);
router.get("/:id", authMiddleware, permission("cases.read"), controller.getById);
router.post("/", authMiddleware, permission("cases.create"), controller.create);
router.put("/:id/send", authMiddleware, permission("cases.create"), controller.send);
router.put("/:id/verify", authMiddleware, permission("cases.update"), controller.verify);
router.put("/:id/withdraw", authMiddleware, permission("cases.create"), controller.withdraw);
router.put("/:id/complete", authMiddleware, permission("cases.update"), uploadPath, uploader.fields([{ name: "court_file", maxCount: 1 }]), controller.complete);
// Nggak dikunci cases.delete: Draft boleh dihapus pemiliknya, dicek di service.remove
router.delete("/:id", authMiddleware, controller.remove);

router.get("/:id/file/:field", authMiddleware, permission("cases.read"), file.view);
router.get("/:id/pdf", authMiddleware, permission("cases.read"), controller.downloadPdf);

export default router;
