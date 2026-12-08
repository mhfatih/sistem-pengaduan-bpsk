import React, { useEffect, useState } from "react";
import { Save, Type, Phone, BarChart3, Image } from "lucide-react";
import { update } from "../api";
import { API_BASE_URL } from "../../../shared/apiClient";
import LoadingOverlay from "../../../shared/components/LoadingOverlay";
import FilePreview from "../../../shared/components/FilePreview";
import { useToast } from "../../../shared/hooks/useToast";
import { useObjectUrl } from "../../../shared/hooks/useObjectUrl";
import { refetchAppConfig } from "../../../shared/hooks/useAppConfig";
import { Button, Card, CardHeader, CardBody, Field, Input, Textarea, Switch } from "../../../ui";
import FilePicker from "../../../ui/FilePicker";

// Satu berkas branding: pratinjau berkas lama atau yang baru dipilih, lalu tombol pilih berkas.
const BrandFile = ({ label, hint, file, onPick, onClearPicked, existingPath, existingUrl, removing, onRemoveExisting, disabled }) => {
  const previewUrl = useObjectUrl(file);
  return (
    <Field label={label} hint={hint}>
      {file ? (
        <div className="mb-3">
          <FilePreview path={file.name} url={previewUrl} emptyText="" onRemove={onClearPicked} />
        </div>
      ) : (
        existingPath &&
        !removing && (
          <div className="mb-3">
            <FilePreview path={existingPath} url={existingUrl} emptyText="" onRemove={onRemoveExisting} />
          </div>
        )
      )}
      <FilePicker accept="image/*" onChange={onPick} disabled={disabled} selectedName={file?.name} removing={removing} />
    </Field>
  );
};

const ConfigForm = ({ configData, onRefresh }) => {
  const toast = useToast();
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    contact_phone: "",
    contact_email: "",
    contact_hours: "",
  });
  const [authPictureFile, setAuthPictureFile] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [removeAuthPictureFile, setRemoveAuthPictureFile] = useState(false);
  const [removeLogoFile, setRemoveLogoFile] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (configData) {
      setFormData({
        name: configData.name || "",
        description: configData.description || "",
        contact_phone: configData.contact_phone || "",
        contact_email: configData.contact_email || "",
        contact_hours: configData.contact_hours || "",
      });
    }
  }, [configData]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);

      // FormData agar berkas ikut terkirim
      const data = new FormData();
      data.append("name", formData.name);
      data.append("description", formData.description);
      data.append("contact_phone", formData.contact_phone);
      data.append("contact_email", formData.contact_email);
      data.append("contact_hours", formData.contact_hours);

      if (authPictureFile) data.append("auth_picture_file", authPictureFile);
      else if (removeAuthPictureFile) data.append("remove_auth_picture_file", "1");

      if (logoFile) data.append("logo_file", logoFile);
      else if (removeLogoFile) data.append("remove_logo_file", "1");

      await update(data);
      toast.success("Konfigurasi berhasil diperbarui");

      // Sidebar/header baca nama dan logo dari cache useAppConfig, jadi perlu refetch biar perubahan langsung terlihat
      await refetchAppConfig();
      onRefresh?.();
    } catch (err) {
      toast.error("Gagal memperbarui konfigurasi: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <LoadingOverlay show={submitting} title="Menyimpan konfigurasi..." message="Mohon tunggu sebentar, perubahan sedang diproses." />

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader icon={Type} title="Identitas dashboard" subtitle="Nama dan deskripsi aplikasi" />
          <CardBody className="space-y-4">
            <Field label="Nama dashboard" hint="Nama ini tampil di sidebar, judul tab browser, dan halaman login.">
              <Input name="name" value={formData.name} onChange={handleChange} disabled={submitting} placeholder="Contoh: BPSK Banten" />
            </Field>
            <Field label="Deskripsi" hint="Kalimat pengantar singkat tentang BPSK yang tampil di halaman depan.">
              <Textarea name="description" rows={2} value={formData.description} onChange={handleChange} disabled={submitting} placeholder="Ketik deskripsi..." />
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader icon={Phone} title="Informasi kontak" subtitle="Tampil di footer landing page" />
          <CardBody className="space-y-4">
            <Field label="Nomor telepon / WhatsApp">
              <Input name="contact_phone" value={formData.contact_phone} onChange={handleChange} disabled={submitting} placeholder="Contoh: (0254) 123456" />
            </Field>
            <Field label="Email resmi">
              <Input type="email" name="contact_email" value={formData.contact_email} onChange={handleChange} disabled={submitting} placeholder="Contoh: info@bpskbanten.go.id" />
            </Field>
            <Field label="Jam operasional" hint="Kosongkan kalau belum ingin ditampilkan.">
              <Input name="contact_hours" value={formData.contact_hours} onChange={handleChange} disabled={submitting} placeholder="Contoh: Senin - Jumat, 08.00 - 16.00 WIB" />
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader icon={Image} title="Media dan branding" subtitle="Logo dan gambar latar halaman masuk" />
          <CardBody className="space-y-6">
            <BrandFile
              label="Logo / ikon dashboard"
              hint="Tampil di sidebar dan sebagai favicon tab browser. Disarankan gambar persegi (mis. 512x512px)."
              file={logoFile}
              onPick={(e) => {
                if (e.target.files?.[0]) {
                  setLogoFile(e.target.files[0]);
                  setRemoveLogoFile(false);
                }
              }}
              onClearPicked={() => setLogoFile(null)}
              existingPath={configData?.logo_file}
              existingUrl={`${API_BASE_URL}/config/file/logo_file`}
              removing={removeLogoFile}
              onRemoveExisting={() => {
                setLogoFile(null);
                setRemoveLogoFile(true);
              }}
              disabled={submitting}
            />

            <BrandFile
              label="Gambar latar halaman masuk"
              file={authPictureFile}
              onPick={(e) => {
                if (e.target.files?.[0]) {
                  setAuthPictureFile(e.target.files[0]);
                  setRemoveAuthPictureFile(false);
                }
              }}
              onClearPicked={() => setAuthPictureFile(null)}
              existingPath={configData?.auth_picture_file}
              existingUrl={`${API_BASE_URL}/config/file/auth_picture_file`}
              removing={removeAuthPictureFile}
              onRemoveExisting={() => {
                setAuthPictureFile(null);
                setRemoveAuthPictureFile(true);
              }}
              disabled={submitting}
            />
          </CardBody>
        </Card>

        <div className="sticky bottom-0 -mx-4 flex justify-end border-t border-line bg-canvas/90 px-4 py-3 backdrop-blur md:-mx-8 md:px-8">
          <Button type="submit" variant="primary" icon={Save} loading={submitting}>
            {submitting ? "Menyimpan..." : "Simpan"}
          </Button>
        </div>
      </form>
    </>
  );
};

export default ConfigForm;
