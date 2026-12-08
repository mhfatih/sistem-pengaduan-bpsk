import React, { useEffect, useState } from "react";
import { Type, Phone } from "lucide-react";
import { update, create, resolveMapLink, getCities } from "../api";
import LoadingOverlay from "../../../shared/components/LoadingOverlay";
import { isMapShortlink } from "../../../shared/utils/mapEmbed";
import { Field, Input, Select, Textarea } from "../../../ui";
import { FormShell, FormSection } from "../../../ui/crud";

const EMPTY_FORM = {
  name: "",
  description: "",
  location: "",
  address: "",
  phone: "",
  email: "",
  postal_code: "",
  city_id: "",
};

const WorkAreaForm = ({ workAreaId, workAreaData, isCreate = false, note, onSuccess, onCancel }) => {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [cities, setCities] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [resolvingLink, setResolvingLink] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    getCities()
      .then((res) => setCities(Array.isArray(res) ? res : res?.data || []))
      .catch(() => setCities([]));
  }, []);

  useEffect(() => {
    if (!isCreate && workAreaData) {
      setFormData({
        name: workAreaData.name || "",
        description: workAreaData.description || "",
        location: workAreaData.location || "",
        address: workAreaData.address || "",
        phone: workAreaData.phone || "",
        email: workAreaData.email || "",
        postal_code: workAreaData.postal_code || "",
        city_id: workAreaData.city_id || "",
      });
    }
  }, [workAreaData, isCreate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!formData.name) {
      setErrorMessage("Nama wilayah kerja wajib diisi!");
      return;
    }

    try {
      setSubmitting(true);

      // Tautan pendek (maps.app.goo.gl) diselesaikan dulu ke URL google.com/maps asli sebelum disimpan biar bisa di-iframe
      let payload = formData;
      if (isMapShortlink(formData.location)) {
        setResolvingLink(true);
        try {
          const res = await resolveMapLink(formData.location);
          payload = { ...formData, location: res.data.resolvedUrl };
          setFormData(payload);
        } finally {
          setResolvingLink(false);
        }
      }

      if (isCreate) await create(payload);
      else await update(workAreaId, payload);
      onSuccess?.();
    } catch (err) {
      setErrorMessage(`Gagal ${isCreate ? "menambahkan" : "memperbarui"} wilayah kerja: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <LoadingOverlay
        show={submitting}
        title={resolvingLink ? "Memproses link maps..." : isCreate ? "Menambahkan wilayah kerja..." : "Menyimpan perubahan..."}
        message={resolvingLink ? "Mohon tunggu, sedang mengambil lokasi lengkap dari link yang ditempel." : "Mohon tunggu sebentar, data wilayah kerja sedang diproses."}
      />

      <FormShell onSubmit={handleSave} onCancel={onCancel} submitting={submitting} error={errorMessage} note={note} className="space-y-5">
        <FormSection title="Informasi dasar" icon={Type}>
          <Field label="Nama wilayah kerja" required hint="Nama singkat wilayah kerja yang tampil di menu, dashboard, dan daftar pengaduan.">
            <Input name="name" value={formData.name} onChange={handleChange} disabled={submitting} placeholder="Contoh: WKP 3" />
          </Field>
          <Field label="Deskripsi" hint="Opsional. Cakupan atau catatan singkat tentang wilayah kerja ini.">
            <Textarea name="description" rows={3} value={formData.description} onChange={handleChange} disabled={submitting} placeholder="Contoh: Melayani pengaduan konsumen untuk wilayah kerja ini beserta kabupaten/kota di dalamnya." />
          </Field>
        </FormSection>

        <FormSection title="Kontak dan alamat kantor" icon={Phone}>
          <Field label="Alamat kantor" hint="Alamat kantor yang tampil pada halaman detail wilayah kerja.">
            <Textarea name="address" rows={2} value={formData.address} onChange={handleChange} disabled={submitting} placeholder="Contoh: Jl. Jenderal Sudirman No. 10, Kompleks Perkantoran" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="No. Telepon/HP" hint="Nomor telepon atau WhatsApp kantor yang bisa dihubungi masyarakat.">
              <Input name="phone" value={formData.phone} onChange={handleChange} disabled={submitting} placeholder="Contoh: (0254) 123-456" />
            </Field>
            <Field label="Email" hint="Email resmi kantor.">
              <Input type="email" name="email" value={formData.email} onChange={handleChange} disabled={submitting} placeholder="Contoh: sekretariat.bpsk@banten.go.id" />
            </Field>
            <Field label="Kode pos" hint="Kode pos kantor.">
              <Input name="postal_code" value={formData.postal_code} onChange={handleChange} disabled={submitting} placeholder="Contoh: 42191" />
            </Field>
            <Field label="Kabupaten/kota kantor" hint="Kabupaten/kota tempat kantor ini berada.">
              <Select name="city_id" value={formData.city_id} onChange={handleChange} disabled={submitting}>
                <option value="">-- Pilih kabupaten/kota --</option>
                {cities.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field
            label="Lokasi"
            hint="Dipakai untuk menampilkan peta di halaman detail. Isi nama kota/landmark, atau tempel link Google Maps (buka lokasi di Google Maps, Bagikan, Salin link) agar lebih presisi."
          >
            <Input name="location" value={formData.location} onChange={handleChange} disabled={submitting} placeholder="Contoh: Kantor Kecamatan Setempat, atau tempel link Google Maps" />
          </Field>
        </FormSection>
      </FormShell>
    </>
  );
};

export default WorkAreaForm;
