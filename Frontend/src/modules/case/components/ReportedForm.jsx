import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Save, Plus, Trash2, Building2 } from "lucide-react";
import { updateReported, getCities } from "../api";
import { fetchNextStepPath } from "../utils/caseSteps";
import LoadingOverlay from "../../../shared/components/LoadingOverlay";
import { useToast } from "../../../shared/hooks/useToast";
import { Button, Card, CardHeader, CardBody, Field, IconButton, Input, Select, Textarea } from "../../../ui";

const emptyItem = (sortOrder) => ({
  id: "",
  sort_order: sortOrder,
  city_id: "",
  company: "",
  owner: "",
  address: "",
  postal_code: "",
  phone: "",
  email: "",
});

const ReportedForm = ({ id, initialItems, onRefresh, backTo }) => {
  const navigate = useNavigate();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [itemErrors, setItemErrors] = useState([]);
  const [cities, setCities] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);

  useEffect(() => {
    const fetchCities = async () => {
      try {
        setLoadingCities(true);
        const res = await getCities();
        setCities(Array.isArray(res) ? res : res?.data || []);
      } catch (err) {
        console.error("Gagal memuat data wilayah:", err);
      } finally {
        setLoadingCities(false);
      }
    };
    fetchCities();
  }, []);

  useEffect(() => {
    if (initialItems && initialItems.length > 0) setItems(initialItems);
    else setItems([emptyItem(1)]);
  }, [initialItems]);

  const handleItemChange = (index, e) => {
    const { name, value } = e.target;
    setItems((prevItems) => prevItems.map((item, idx) => (idx === index ? { ...item, [name]: value } : item)));
    setItemErrors((prev) => {
      if (!prev[index]) return prev;
      const next = [...prev];
      const nextItemErrors = { ...next[index] };
      delete nextItemErrors[name];
      // Email dan No. telepon saling menggantikan: begitu salah satu diisi, error keduanya hilang.
      if (name === "email" || name === "phone") {
        delete nextItemErrors.email;
        delete nextItemErrors.phone;
      }
      next[index] = Object.keys(nextItemErrors).length > 0 ? nextItemErrors : undefined;
      return next;
    });
  };

  const handleAddItem = () => {
    setItems((prev) => [...prev, emptyItem(prev.length + 1)]);
    setItemErrors([]);
  };

  const handleRemoveItem = (index) => {
    if (items.length === 1) {
      toast.warning("Minimal harus ada 1 pihak terlapor.");
      return;
    }
    setItems((prev) => prev.filter((_, idx) => idx !== index));
    setItemErrors([]);
  };

  const handleSave = async (e) => {
    e.preventDefault();

    const newItemErrors = items.map((item) => {
      const errs = {};
      if (!item.company.trim()) errs.company = "Nama perusahaan / instansi wajib diisi";
      if (!item.owner.trim()) errs.owner = "Nama pemilik / terlapor wajib diisi";
      if (!item.email.trim() && !item.phone.trim()) {
        errs.email = "Isi salah satu: email atau no. telepon";
        errs.phone = "Isi salah satu: email atau no. telepon";
      } else if (item.phone.trim() && item.phone.replace(/\D/g, "").length < 10) {
        errs.phone = "No. telepon minimal 10 digit";
      }
      if (!item.postal_code.trim()) errs.postal_code = "Kode pos wajib diisi";
      if (!item.city_id) errs.city_id = "Wilayah wajib dipilih";
      if (!item.address.trim()) errs.address = "Alamat lengkap wajib diisi";
      return Object.keys(errs).length > 0 ? errs : undefined;
    });
    if (newItemErrors.some(Boolean)) {
      setItemErrors(newItemErrors);
      toast.warning("Mohon periksa kembali data yang ditandai merah");
      return;
    }
    setItemErrors([]);

    try {
      setSubmitting(true);
      const itemsWithSortOrder = items.map((item, index) => ({ ...item, sort_order: String(index + 1) }));
      await updateReported(id, { items: itemsWithSortOrder });

      if (onRefresh) await onRefresh();

      toast.success("Data terlapor berhasil disimpan");
      navigate(await fetchNextStepPath(id));
    } catch (err) {
      toast.error("Gagal memperbarui data terlapor: " + err.message);
      setSubmitting(false);
    }
  };

  return (
    <>
      <LoadingOverlay show={submitting} title="Menyimpan data terlapor..." message="Mohon tunggu, perubahan sedang diperbarui." />

      <form onSubmit={handleSave} className="space-y-6" noValidate>
        {items.map((item, index) => {
          const errs = itemErrors[index] || {};
          return (
            <Card key={index}>
              <CardHeader
                icon={Building2}
                title={`Pihak terlapor #${index + 1}`}
                actions={<IconButton icon={Trash2} tone="danger" label="Hapus pihak ini" onClick={() => handleRemoveItem(index)} disabled={submitting} />}
              />
              <CardBody className="grid gap-x-5 gap-y-4 md:grid-cols-2">
                <Field label="Perusahaan / instansi" required error={errs.company} hint="Nama toko, perusahaan, atau lembaga yang Anda laporkan.">
                  <Input name="company" value={item.company} onChange={(e) => handleItemChange(index, e)} disabled={submitting} error={!!errs.company} placeholder="Contoh: PT Sumber Makmur" />
                </Field>
                <Field label="Nama pemilik / terlapor" required error={errs.owner} hint="Nama pemilik atau penanggung jawab usaha tersebut.">
                  <Input name="owner" value={item.owner} onChange={(e) => handleItemChange(index, e)} disabled={submitting} error={!!errs.owner} placeholder="Contoh: Budi Santoso" />
                </Field>
                <Field label="Email terlapor" error={errs.email} hint="Email usaha yang dilaporkan, dipakai untuk pemberitahuan sidang.">
                  <Input type="email" name="email" value={item.email} onChange={(e) => handleItemChange(index, e)} disabled={submitting} error={!!errs.email} placeholder="nama@example.com" />
                </Field>
                <Field label="No. telepon" error={errs.phone} hint="Nomor telepon atau WhatsApp usaha yang bisa dihubungi.">
                  <Input name="phone" inputMode="numeric" value={item.phone} onChange={(e) => handleItemChange(index, e)} disabled={submitting} error={!!errs.phone} placeholder="082187654321" />
                </Field>
                <Field label="Kode pos" required error={errs.postal_code} hint="Kode pos lokasi usaha.">
                  <Input name="postal_code" value={item.postal_code} onChange={(e) => handleItemChange(index, e)} disabled={submitting} error={!!errs.postal_code} placeholder="53214" />
                </Field>
                <Field label="Wilayah" required error={errs.city_id} hint="Kabupaten/kota lokasi usaha yang dilaporkan.">
                  <Select name="city_id" value={item.city_id || ""} onChange={(e) => handleItemChange(index, e)} disabled={submitting || loadingCities} error={!!errs.city_id}>
                    <option value="">{loadingCities ? "Memuat wilayah..." : "Pilih wilayah"}</option>
                    {cities.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name || t.city_name || `Wilayah ${t.id}`}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Alamat lengkap" required error={errs.address} hint="Alamat usaha selengkap mungkin: nama jalan, nomor, RT/RW, dan kelurahan." className="md:col-span-2">
                  <Textarea name="address" rows={2} value={item.address || ""} onChange={(e) => handleItemChange(index, e)} disabled={submitting} error={!!errs.address} placeholder="Contoh: Jl. Merdeka No. 10, RT 01/RW 02, Kelurahan Sukamaju" />
                </Field>
              </CardBody>
            </Card>
          );
        })}

        <button
          type="button"
          onClick={handleAddItem}
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-card border-2 border-dashed border-line-strong py-3 text-sm font-medium text-muted transition hover:border-accent hover:text-accent disabled:opacity-50"
        >
          <Plus size={16} /> Tambah pihak terlapor baru
        </button>

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button onClick={() => navigate(backTo || `/cases/${id}/view`)} disabled={submitting}>
            Batal
          </Button>
          <Button type="submit" variant="primary" icon={Save} loading={submitting}>
            Simpan
          </Button>
        </div>
      </form>
    </>
  );
};

export default ReportedForm;
