import { deleteStored } from "./storage.util.js";

// Menghapus berkas lama (Cloudinary atau lokal) tanpa menunggu hasilnya; kegagalan hanya dicatat.
export const deleteFile = (ref) => {
  if (!ref) return;
  deleteStored(ref);
};

// shouldRemove cuma berlaku kalau nggak ada file baru; file baru selalu menang
export const replaceFile = (oldFile, newFile, shouldRemove = false) => {
  if (newFile) {
    if (oldFile && newFile !== oldFile) {
      deleteFile(oldFile);
    }
    return newFile;
  }

  if (shouldRemove) {
    deleteFile(oldFile);
    return null;
  }

  return oldFile ?? null;
};