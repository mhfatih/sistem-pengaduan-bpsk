import express from "express";
import * as controller from "../controller/controller.js";
import { authMiddleware } from "../../../middlewares/auth.middleware.js";
import { uploader } from "../../../middlewares/uploader.middleware.js";

const router = express.Router();

// Foto profil disimpan per pengguna di folder profile/<id> sebagai berkas pribadi.
const pictureUploadPath = (req, res, next) => {
  req.uploadPath = `profile/${req.user.id}`;
  req.uploadType = "authenticated";
  next();
};

router.get("/", authMiddleware, controller.getProfile);
router.put("/", authMiddleware, controller.updateProfile);

router.put("/picture", authMiddleware, pictureUploadPath, uploader.single("picture"), controller.uploadPicture);
router.delete("/picture", authMiddleware, controller.deletePicture);
router.get("/picture/:id", authMiddleware, controller.viewPicture);

export default router;
