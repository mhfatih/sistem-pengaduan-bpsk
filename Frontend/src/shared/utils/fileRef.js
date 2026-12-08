// Berkas Cloudinary tersimpan "cld|<tipe>|<jenis>|<format>|<id>", berkas lama berupa path. Mengembalikan ekstensi (huruf kecil, tanpa titik) atau ""
export const fileExtension = (ref) => {
  if (!ref || typeof ref !== "string") return "";
  const ext = ref.startsWith("cld|") ? ref.split("|")[3] : ref.split(".").pop();
  return (ext || "").toLowerCase();
};
