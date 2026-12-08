import React, { useEffect, useState, useRef } from "react";
import { ChevronDown } from "lucide-react";
import { update, create } from "../api";
import LoadingOverlay from "../../../shared/components/LoadingOverlay";
import { ICONS, AVAILABLE_ICONS } from "../../../shared/constants/icons";
import { Field, Input, cn, controlClass } from "../../../ui";
import { FormShell } from "../../../ui/crud";

const ModuleForm = ({ moduleId, moduleData, isCreate = false, note, onSuccess, onCancel }) => {
  const [formData, setFormData] = useState({ name: "", label: "", code: "", url: "", icon: "" });
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [showIconPicker, setShowIconPicker] = useState(false);
  const pickerRef = useRef(null);

  useEffect(() => {
    if (!isCreate && moduleData) {
      setFormData({
        name: moduleData.name || "",
        label: moduleData.label || "",
        code: moduleData.code || "",
        url: moduleData.url || "",
        icon: moduleData.icon || "",
      });
    }
  }, [moduleData, isCreate]);

  useEffect(() => {
    const clickOutside = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) setShowIconPicker(false);
    };
    document.addEventListener("mousedown", clickOutside);
    return () => document.removeEventListener("mousedown", clickOutside);
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!formData.name) {
      setErrorMessage("Nama modul wajib diisi!");
      return;
    }

    try {
      setSubmitting(true);
      if (isCreate) await create(formData);
      else await update(moduleId, formData);
      onSuccess?.();
    } catch (err) {
      setErrorMessage(`Gagal ${isCreate ? "menambahkan" : "memperbarui"} modul: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const SelectedIcon = (formData.icon && ICONS[formData.icon]) || ICONS.HelpCircle;

  return (
    <>
      <LoadingOverlay show={submitting} title={isCreate ? "Menambahkan modul..." : "Menyimpan perubahan..."} message="Mohon tunggu sebentar, data modul sedang diproses." />

      <FormShell onSubmit={handleSave} onCancel={onCancel} submitting={submitting} error={errorMessage} note={note}>
        <Field label="Nama modul" required hint="Nama modul yang dipakai di daftar hak akses.">
          <Input name="name" value={formData.name} onChange={handleChange} disabled={submitting} placeholder="Contoh: Module" />
        </Field>
        <Field label="Label" hint="Tulisan yang tampil pada menu sidebar.">
          <Input name="label" value={formData.label} onChange={handleChange} disabled={submitting} placeholder="Label" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kode" hint="Kode unik modul, dipakai sistem untuk hak akses. Jangan diubah sembarangan.">
            <Input name="code" value={formData.code} onChange={handleChange} disabled={submitting} placeholder="Kode" />
          </Field>
          <Field label="URL" hint="Alamat halaman modul, diawali garis miring, misalnya /cases.">
            <Input name="url" value={formData.url} onChange={handleChange} disabled={submitting} placeholder="/contoh" />
          </Field>
        </div>

        <Field label="Ikon menu sidebar" hint="Ikon yang tampil di samping label pada menu sidebar.">
          <div className="relative" ref={pickerRef}>
            <button
              type="button"
              disabled={submitting}
              onClick={() => setShowIconPicker((v) => !v)}
              className={cn(controlClass(false, "flex h-10 items-center justify-between text-left"))}
            >
              <span className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded bg-subtle text-ink">
                  <SelectedIcon size={15} />
                </span>
                <span className={formData.icon ? "text-ink" : "text-faint"}>{formData.icon || "Pilih ikon sidebar..."}</span>
              </span>
              <ChevronDown size={16} className="text-faint" />
            </button>

            {showIconPicker && (
              <div className="absolute z-20 mt-1.5 grid max-h-56 w-full grid-cols-8 gap-1.5 overflow-y-auto rounded-card border border-line bg-surface p-2.5 shadow-pop">
                {AVAILABLE_ICONS.map((iconName) => {
                  const IconComp = ICONS[iconName];
                  const active = formData.icon === iconName;
                  return (
                    <button
                      key={iconName}
                      type="button"
                      title={iconName}
                      onClick={() => {
                        setFormData((prev) => ({ ...prev, icon: iconName }));
                        setShowIconPicker(false);
                      }}
                      className={cn(
                        "flex h-9 items-center justify-center rounded-control border transition",
                        active ? "border-accent bg-accent-soft text-accent-ink" : "border-transparent text-muted hover:bg-subtle hover:text-ink"
                      )}
                    >
                      <IconComp size={18} />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </Field>
      </FormShell>
    </>
  );
};

export default ModuleForm;
