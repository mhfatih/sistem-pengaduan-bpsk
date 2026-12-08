import React, { useRef, useState } from "react";
import { FileText, Upload } from "lucide-react";
import { uploadMinutes, getMinutesUrl } from "../api";
import { useAuth } from "../../../shared/hooks/useAuth";
import { useToast } from "../../../shared/hooks/useToast";
import { Button } from "../../../ui";

// Berita acara sidang: lihat berkas, dan unggah/ganti untuk yang berwenang. onChanged dipanggil setelah berhasil unggah
const MinutesSection = ({ courtData, onChanged }) => {
  const { permissions } = useAuth();
  const toast = useToast();
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const canUpload = permissions.includes("courts.update") && courtData?.status !== "Draft";

  if (courtData?.status === "Draft" || (!courtData?.minutes_file && !canUpload)) return null;

  const handleFile = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) return toast.warning("Berita acara harus berupa PDF, JPG, atau PNG");
    try {
      setUploading(true);
      await uploadMinutes(courtData.id, file);
      toast.success("Berita acara berhasil diunggah");
      if (onChanged) await onChanged();
    } catch (err) {
      toast.error("Gagal mengunggah berita acara: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {courtData?.minutes_file ? (
          <Button size="sm" icon={FileText} href={getMinutesUrl(courtData.id)}>
            Lihat berita acara
          </Button>
        ) : (
          <span className="text-sm italic text-faint">Belum ada berita acara yang diunggah.</span>
        )}
        {canUpload && (
          <>
            <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={handleFile} />
            <Button size="sm" variant="primary" icon={Upload} loading={uploading} onClick={() => fileRef.current?.click()}>
              {courtData?.minutes_file ? "Ganti berkas" : "Unggah berita acara"}
            </Button>
          </>
        )}
      </div>
      <p className="text-xs text-muted">Pindaian atau foto berita acara yang sudah ditandatangani. Format PDF, JPG, atau PNG, maksimal 5 MB.</p>
    </div>
  );
};

export default MinutesSection;
