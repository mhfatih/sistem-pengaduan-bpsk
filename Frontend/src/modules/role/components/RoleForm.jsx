import React, { useEffect, useState } from "react";
import { update, create } from "../api";
import ConfirmModal from "../../../shared/components/ConfirmModal";
import { useToast } from "../../../shared/hooks/useToast";
import { Field, Input, Textarea } from "../../../ui";
import { FormShell } from "../../../ui/crud";

const RoleForm = ({ roleId, roleData, onRefresh, isCreate = false, note, onSuccess, onCancel }) => {
  const toast = useToast();
  const [formData, setFormData] = useState({ name: "", description: "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  useEffect(() => {
    if (!isCreate && roleData) {
      setFormData({ name: roleData.name || "", description: roleData.description || "" });
    }
  }, [roleData, isCreate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setErrors({ name: "Nama role wajib diisi" });
      toast.warning("Mohon periksa kembali data yang ditandai merah");
      return;
    }
    setErrors({});
    setIsConfirmOpen(true);
  };

  const handleConfirmSave = async () => {
    try {
      setSubmitting(true);
      if (isCreate) {
        const res = await create(formData);
        const newRoleId = res?.data?.id || res?.id;
        setIsConfirmOpen(false);
        toast.success("Role baru berhasil ditambahkan");
        onSuccess?.(newRoleId);
      } else {
        await update(roleId, formData);
        setIsConfirmOpen(false);
        toast.success("Role berhasil diperbarui");
        onRefresh?.();
      }
    } catch (err) {
      toast.error(`Gagal ${isCreate ? "menambahkan" : "memperbarui"} role: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <FormShell
        onSubmit={handleSubmit}
        onCancel={onCancel}
        submitting={submitting}
        note={note}
        submitLabel={isCreate ? "Simpan" : "Simpan role"}
        className="rounded-card border border-line p-4"
      >
        <Field label="Nama role" required error={errors.name} hint="Nama kelompok akses, misalnya Admin atau Petugas.">
          <Input name="name" value={formData.name} onChange={handleChange} disabled={submitting} error={!!errors.name} placeholder="Contoh: Admin" />
        </Field>
        <Field label="Deskripsi" hint="Opsional. Jelaskan tugas atau batas kewenangan role ini.">
          <Textarea name="description" rows={2} value={formData.description} onChange={handleChange} disabled={submitting} placeholder="Ketik deskripsi role..." />
        </Field>
      </FormShell>

      <ConfirmModal
        isOpen={isConfirmOpen}
        title={isCreate ? "Tambah Role" : "Ubah Role"}
        message={`Apakah Anda yakin ingin ${isCreate ? "menambahkan role baru ini" : "menyimpan perubahan data role ini"}?`}
        confirmText="Ya, simpan"
        variant="info"
        isLoading={submitting}
        onConfirm={handleConfirmSave}
        onClose={() => setIsConfirmOpen(false)}
      />
    </>
  );
};

export default RoleForm;
