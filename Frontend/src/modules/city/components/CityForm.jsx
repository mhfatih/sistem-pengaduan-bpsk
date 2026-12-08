import React, { useEffect, useState } from "react";
import { update, create } from "../api";
import { getAll as getWorkAreas } from "../../workArea/api";
import { useToast } from "../../../shared/hooks/useToast";
import { Field, Input, Select, Textarea } from "../../../ui";
import { FormShell } from "../../../ui/crud";

const CityForm = ({ cityId, cityData, isCreate = false, note, onSuccess, onCancel }) => {
  const toast = useToast();
  const [formData, setFormData] = useState({ name: "", description: "", work_area_id: "" });
  const [errors, setErrors] = useState({});
  const [work_areas, setWorkAreas] = useState([]);
  const [loadingWorkAreas, setLoadingWorkAreas] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getWorkAreas("", 1, 999)
      .then((res) => setWorkAreas(res.data || []))
      .catch((err) => console.error("Gagal mengambil data wilayah kerja:", err))
      .finally(() => setLoadingWorkAreas(false));
  }, []);

  useEffect(() => {
    if (!isCreate && cityData) {
      setFormData({
        name: cityData.name || "",
        description: cityData.description || "",
        work_area_id: cityData.work_area_id || "",
      });
    }
  }, [cityData, isCreate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  };

  const handleSave = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!formData.name) newErrors.name = "Nama kabupaten/kota wajib diisi";
    if (!formData.work_area_id) newErrors.work_area_id = "Wilayah kerja wajib dipilih";
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.warning("Mohon periksa kembali data yang ditandai merah");
      return;
    }
    setErrors({});

    try {
      setSubmitting(true);
      if (isCreate) {
        await create(formData);
        toast.success("Kabupaten/kota baru berhasil ditambahkan");
      } else {
        await update(cityId, formData);
        toast.success("Kabupaten/kota berhasil diperbarui");
      }
      onSuccess?.();
    } catch (err) {
      toast.error(`Gagal ${isCreate ? "menambahkan" : "memperbarui"} kabupaten/kota: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FormShell onSubmit={handleSave} onCancel={onCancel} submitting={submitting} note={note}>
      <Field label="Nama kabupaten/kota" required error={errors.name} hint='Tulis lengkap beserta jenisnya, misalnya "Kabupaten Serang" atau "Kota Serang".'>
        <Input name="name" value={formData.name} onChange={handleChange} disabled={submitting} error={!!errors.name} placeholder="Contoh: Kota Tangerang" />
      </Field>

      <Field label="Wilayah kerja" required error={errors.work_area_id} hint="Kantor wilayah kerja yang menaungi kabupaten/kota ini.">
        <Select name="work_area_id" value={formData.work_area_id} onChange={handleChange} disabled={submitting || loadingWorkAreas} error={!!errors.work_area_id}>
          <option value="">{loadingWorkAreas ? "Mengambil data wilayah kerja..." : "Pilih wilayah kerja"}</option>
          {work_areas.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Deskripsi" hint="Opsional. Catatan singkat tentang kabupaten/kota ini.">
        <Textarea name="description" rows={3} value={formData.description} onChange={handleChange} disabled={submitting} placeholder="Ketik deskripsi kabupaten/kota..." />
      </Field>
    </FormShell>
  );
};

export default CityForm;
