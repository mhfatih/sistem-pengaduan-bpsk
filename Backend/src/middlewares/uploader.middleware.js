import multer from "multer";
import path from "path";
import { toKebabCase } from "../utils/string.util.js";
import { uploadBuffer, deleteStored } from "../utils/storage.util.js";

// File ditampung di memori lalu langsung ke Cloudinary; file.path berisi referensi penyimpanan
const multerInstance = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ["application/pdf", "image/jpeg", "image/png"];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error("Format file tidak diizinkan"), false);
    }
    cb(null, true);
  },
});

// Cek byte awal file (PDF/JPEG/PNG), karena mimetype dari klien gampang dipalsukan
const SIGNATURES = {
  "application/pdf": [[0x25, 0x50, 0x44, 0x46]],
  "image/jpeg": [[0xff, 0xd8, 0xff]],
  "image/png": [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
};
const hasValidSignature = (file) => {
  const signs = SIGNATURES[file.mimetype];
  if (!signs || !file.buffer) return false;
  return signs.some((sig) => sig.every((byte, i) => file.buffer[i] === byte));
};

const storeUploads = async (req, res, next) => {
  const uploaded = [];
  try {
    const folder = req.uploadPath;
    if (!folder || typeof folder !== "string") throw new Error("Upload path belum ditentukan");

    const files = req.file ? [req.file] : Object.values(req.files || {}).flat();
    if (files.some((f) => !hasValidSignature(f))) throw new Error("Isi berkas tidak sesuai dengan format yang diizinkan");
    for (const file of files) {
      const ref = await uploadBuffer(file.buffer, {
        folder,
        type: req.uploadType || "authenticated",
        name: toKebabCase(file.fieldname),
        ext: path.extname(file.originalname),
      });
      uploaded.push(ref);
      file.path = ref;
      delete file.buffer;
    }
    next();
  } catch (err) {
    // Jangan menyisakan berkas yatim jika sebagian sudah terlanjur terunggah.
    await Promise.all(uploaded.map((ref) => deleteStored(ref)));
    next(err);
  }
};

// Mengembalikan array middleware (Express meratakannya): multer lalu pengunggahan ke penyimpanan.
export const uploader = {
  single: (name) => [multerInstance.single(name), storeUploads],
  fields: (fields) => [multerInstance.fields(fields), storeUploads],
};
