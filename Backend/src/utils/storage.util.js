import fs from "fs";
import path from "path";
import { Readable } from "stream";
import cloudinary, { isCloudinaryConfigured } from "../config/cloudinary.js";

// Cloudinary: "authenticated" buat berkas pribadi (KTP, bukti, putusan), "upload" buat aset publik. Referensi di DB: cld|<type>|<resource_type>|<format>|<public_id>; path lokal lama tetap dikenali

const PREFIX = "cld";
const ROOT_FOLDER = "bpsk";
const MIME_BY_FORMAT = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
};

export const isCloudRef = (value) => typeof value === "string" && value.startsWith(`${PREFIX}|`);

export const parseRef = (ref) => {
  const [, type, resourceType, format, ...rest] = ref.split("|");
  return { type, resourceType, format: format || "", publicId: rest.join("|") };
};

const buildRef = ({ type, resource_type, format, public_id }) => [PREFIX, type, resource_type, format || "", public_id].join("|");

// Ekstensi berkas (".pdf", ".png") dari referensi, untuk nama lampiran email.
export const refExtension = (ref) => {
  if (!ref) return "";
  if (isCloudRef(ref)) {
    const { format, publicId } = parseRef(ref);
    return format ? `.${format}` : path.extname(publicId);
  }
  return path.extname(ref);
};

export const mimeOf = (ref) => {
  const ext = refExtension(ref).replace(".", "").toLowerCase();
  return MIME_BY_FORMAT[ext] || "application/octet-stream";
};

const productionGuard = () => {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Penyimpanan file (Cloudinary) belum dikonfigurasi");
  }
};

// Unggah berkas dan kembalikan referensinya; tanpa kredensial Cloudinary (khusus development) disimpan di folder uploads/
export const uploadBuffer = async (buffer, { folder, type = "authenticated", name = "file", ext = "" }) => {
  const baseName = `${Date.now()}-${name}`;

  if (!isCloudinaryConfigured()) {
    productionGuard();
    const dir = path.join("uploads", type === "authenticated" ? "private" : "public", folder);
    fs.mkdirSync(dir, { recursive: true });
    const target = path.join(dir, `${baseName}${ext}`);
    fs.writeFileSync(target, buffer);
    return target;
  }

  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `${ROOT_FOLDER}/${folder}`, public_id: baseName, type, resource_type: "auto", overwrite: false },
      (err, res) => (err ? reject(err) : resolve(res))
    );
    stream.end(buffer);
  });
  return buildRef(result);
};

// URL sementara buat ambil berkas: berkas pribadi pakai URL bertanda tangan yang cepat kedaluwarsa, berkas publik pakai URL CDN biasa
const sourceUrl = (ref) => {
  const { type, resourceType, format, publicId } = parseRef(ref);
  if (type === "authenticated") {
    return cloudinary.utils.private_download_url(publicId, format || "", {
      resource_type: resourceType,
      type,
      expires_at: Math.floor(Date.now() / 1000) + 300,
    });
  }
  return cloudinary.url(publicId, { resource_type: resourceType, type, format: format || undefined, secure: true });
};

const fetchCloud = async (ref) => {
  const response = await fetch(sourceUrl(ref));
  if (!response.ok) throw new Error("File tidak ditemukan di server");
  return response;
};

export const readStoredBuffer = async (ref) => {
  if (isCloudRef(ref)) return Buffer.from(await (await fetchCloud(ref)).arrayBuffer());
  return fs.promises.readFile(path.resolve(ref));
};

// Mengirim berkas ke klien. `isPublic` menentukan header cache: aset publik boleh di-cache, berkas pribadi tidak.
export const sendStored = async (res, ref, { isPublic = false, cacheControl } = {}) => {
  res.setHeader("Cache-Control", cacheControl || (isPublic ? "public, max-age=3600" : "private, no-store"));

  if (!isCloudRef(ref)) {
    const absolute = path.resolve(ref);
    if (!fs.existsSync(absolute)) throw new Error("File tidak ditemukan di server");
    return res.sendFile(absolute);
  }

  const upstream = await fetchCloud(ref);
  res.setHeader("Content-Type", mimeOf(ref));
  res.setHeader("Content-Disposition", "inline");
  const length = upstream.headers.get("content-length");
  if (length) res.setHeader("Content-Length", length);
  Readable.fromWeb(upstream.body).pipe(res);
};

// Menghapus berkas (Cloudinary maupun lokal). Kegagalan hanya dicatat, tidak menggagalkan proses pemanggil.
export const deleteStored = async (ref) => {
  if (!ref) return;
  try {
    if (isCloudRef(ref)) {
      const { type, resourceType, publicId } = parseRef(ref);
      await cloudinary.uploader.destroy(publicId, { resource_type: resourceType, type, invalidate: true });
    } else if (fs.existsSync(ref)) {
      fs.unlinkSync(ref);
    }
  } catch (err) {
    console.error("Failed to delete file:", err.message);
  }
};
