import * as service from "../service/service.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";
import { mimeOf, readStoredBuffer } from "../../../utils/storage.util.js";

export const getProfile = asyncHandler(async (req, res) => {
    const data = await service.getProfile(req.user);

    res.json({
      message: "Berhasil mengambil data profil",
      data: data,
    });
});

export const updateProfile = asyncHandler(async (req, res) => {
    const { name, nik, age, gender, phone, address, postal_code, city_id } = req.body;
    const data = await service.updateProfile(req.user, { name, nik, age, gender, phone, address, postal_code, city_id });

    res.json({
      message: "Profil berhasil diperbarui",
      data: data,
    });
});

export const uploadPicture = asyncHandler(async (req, res) => {
    const data = await service.setPicture(req.user, req.file);

    res.json({
      message: "Foto profil berhasil diperbarui",
      data: data,
    });

    // Hangatkan cache server di belakang layar agar tampilan pertama di perangkat lain tidak menunggu Cloudinary.
    warmPicture(data.profile_picture);
});

export const deletePicture = asyncHandler(async (req, res) => {
    await service.removePicture(req.user);

    res.json({ message: "Foto profil dihapus" });
});

// Foto profil kecil, aman di-cache di memori; kuncinya referensi file yang berganti tiap foto diperbarui
const PICTURE_CACHE_LIMIT = 200;
const pictureCache = new Map();

const rememberPicture = (ref, buffer) => {
    if (pictureCache.size >= PICTURE_CACHE_LIMIT) pictureCache.delete(pictureCache.keys().next().value);
    pictureCache.set(ref, buffer);
};

function warmPicture(ref) {
    readStoredBuffer(ref).then((buffer) => rememberPicture(ref, buffer)).catch(() => {});
}

export const viewPicture = async (req, res) => {
    try {
      const ref = await service.getPictureRef(req.params.id);
      let buffer = pictureCache.get(ref);
      if (!buffer) {
        buffer = await readStoredBuffer(ref);
        rememberPicture(ref, buffer);
      }
      res.setHeader("Content-Type", mimeOf(ref));
      res.setHeader("Cache-Control", "private, max-age=86400");
      res.setHeader("Content-Length", buffer.length);
      res.end(buffer);
    } catch (err) {
      res.status(404).json({ message: "Foto profil tidak ditemukan" });
    }
};
