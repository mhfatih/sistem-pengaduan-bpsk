import React, { useRef, useState } from "react";
import { Camera, ImagePlus, Trash2 } from "lucide-react";
import { uploadProfilePicture, deleteProfilePicture } from "../api";
import { useAuth } from "../../../shared/hooks/useAuth";
import UserAvatar from "../../../shared/components/UserAvatar";
import { primeProfilePicture } from "../../../shared/hooks/useProfilePicture";
import { Alert, Avatar, Button, Card, CardBody, CardHeader } from "../../../ui";

const MAX_SIZE = 10 * 1024 * 1024;
const OUTPUT_SIZE = 512;

// Foto dipotong persegi dan diperkecil di browser dulu biar unggahnya cepat
const prepareImage = async (file) => {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const size = Math.min(OUTPUT_SIZE, side);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  bitmap.close?.();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));
  if (!blob) throw new Error("Foto tidak dapat diproses");
  return new File([blob], "profil.jpg", { type: "image/jpeg" });
};

// Foto profil: tampil di pojok kanan atas aplikasi dan di daftar yang memuat nama Anda.
const ProfilePictureCard = () => {
  const { user, refetch } = useAuth();
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  // Pratinjau langsung dari foto yang dipilih, ditampilkan selama unggahan berjalan.
  const [preview, setPreview] = useState(null);

  const hasPicture = Boolean(user?.profile_picture);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // supaya foto yang sama bisa dipilih ulang
    if (!file) return;
    setError("");
    setSuccess("");

    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setError("Foto harus berformat JPG atau PNG.");
      return;
    }
    if (file.size > MAX_SIZE) {
      setError("Ukuran foto maksimal 10 MB.");
      return;
    }

    try {
      setBusy(true);
      const prepared = await prepareImage(file);
      setPreview(URL.createObjectURL(prepared));
      const res = await uploadProfilePicture(prepared);
      await primeProfilePicture(user?.id, res?.data?.profile_picture, prepared);
      await refetch();
      setSuccess("Foto profil berhasil diperbarui.");
    } catch (err) {
      setError("Gagal mengunggah foto: " + err.message);
    } finally {
      setPreview((url) => {
        if (url) URL.revokeObjectURL(url);
        return null;
      });
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    setError("");
    setSuccess("");
    try {
      setBusy(true);
      await deleteProfilePicture();
      await refetch();
      setSuccess("Foto profil dihapus.");
    } catch (err) {
      setError("Gagal menghapus foto: " + err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader icon={Camera} title="Foto profil" subtitle="Tampil di bilah atas aplikasi" />
      <CardBody>
        {error && <Alert tone="bad" className="mb-4">{error}</Alert>}
        {success && <Alert tone="ok" className="mb-4">{success}</Alert>}

        <div className="flex flex-wrap items-center gap-5">
          {preview ? (
            <Avatar name={user?.name} src={preview} size={88} className="ring-4 ring-accent-soft" />
          ) : (
            <UserAvatar user={user} size={88} className="ring-4 ring-accent-soft" />
          )}
          <div>
            <div className="flex flex-wrap gap-2">
              <input ref={inputRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={handleFile} />
              <Button variant="primary" icon={ImagePlus} loading={busy} onClick={() => inputRef.current?.click()}>
                {hasPicture ? "Ganti foto" : "Unggah foto"}
              </Button>
              {hasPicture && (
                <Button icon={Trash2} onClick={handleRemove} disabled={busy}>
                  Hapus
                </Button>
              )}
            </div>
            <p className="mt-2 text-xs text-muted">Format JPG atau PNG, ukuran maksimal 10 MB. Foto otomatis dipotong persegi.</p>
          </div>
        </div>
      </CardBody>
    </Card>
  );
};

export default ProfilePictureCard;
