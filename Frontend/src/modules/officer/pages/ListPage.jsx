import React, { useEffect, useState } from "react";
import { UserCheck } from "lucide-react";
import * as api from "../api";
import { OFFICER_ROLES, officerRoleLabel } from "../constants";
import ConfirmModal from "../../../shared/components/ConfirmModal";
import WorkAreaBadge from "../../../shared/components/WorkAreaBadge";
import DetailRows from "../../../shared/components/DetailRows";
import { useAuth } from "../../../shared/hooks/useAuth";
import { useCrudList } from "../../../shared/hooks/useCrudList";
import { useModuleIcon } from "../../../shared/hooks/useModuleIcon";
import { useToast } from "../../../shared/hooks/useToast";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { Modal, Field, Input, Select, Switch, Badge, TableWrap, Thead, Th, Tr, Td, EmptyState, LoadingRows, rowNumber } from "../../../ui";
import { ListLayout, Toolbar, RowActions, NameCell, FormShell } from "../../../ui/crud";

const EMPTY_FORM = { id: null, work_area_id: "", role: "", name: "", email: "", phone: "", is_active: true };
const FORM_NOTE = "Petugas yang aktif muncul sebagai pilihan anggota majelis dan panitera pada form persidangan di wilayah kerjanya.";

const ListPage = () => {
  usePageTitle("Daftar Petugas");
  const toast = useToast();
  const { user, permissions } = useAuth();
  const Icon = useModuleIcon("officers", UserCheck);
  const userWorkAreaIds = (user?.work_areas || []).map((r) => r.work_area_id);

  const [work_areas, setWorkAreas] = useState([]);
  const [workAreaFilter, setWorkAreaFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  const [form, setForm] = useState(null); // null = popup tertutup
  const [viewing, setViewing] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const list = useCrudList({
    fetcher: ({ search, page, perPage, workAreaFilter: rf, roleFilter: ro }) => api.getAll(search, rf, ro, page, perPage),
    remover: api.remove,
    label: "petugas",
    extra: { workAreaFilter, roleFilter },
  });

  const can = (action) => permissions.includes(`officers.${action}`);

  // Admin hanya memilih wilayah kerjanya sendiri; Superadmin (tanpa wilayah) memilih semuanya.
  const selectableWorkAreas = userWorkAreaIds.length > 0 ? work_areas.filter((r) => userWorkAreaIds.includes(r.id)) : work_areas;

  useEffect(() => {
    api.getWorkAreas().then((res) => setWorkAreas(res.data || [])).catch(() => setWorkAreas([]));
  }, []);

  const openCreate = () => {
    setErrors({});
    setForm({ ...EMPTY_FORM, work_area_id: selectableWorkAreas.length === 1 ? selectableWorkAreas[0].id : "" });
  };
  const openEdit = (item) => {
    setErrors({});
    setForm({ id: item.id, work_area_id: item.work_area_id, role: item.role, name: item.name, email: item.email || "", phone: item.phone || "", is_active: !!Number(item.is_active) });
  };

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!form.work_area_id) newErrors.work_area_id = "Wilayah kerja wajib dipilih";
    if (!form.role) newErrors.role = "Peran wajib dipilih";
    if (!form.name.trim()) newErrors.name = "Nama wajib diisi";
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) newErrors.email = "Format email tidak valid";
    if (form.phone.trim() && form.phone.replace(/\D/g, "").length < 10) newErrors.phone = "No. telepon minimal 10 digit";
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    try {
      setSaving(true);
      const payload = { work_area_id: form.work_area_id, role: form.role, name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), is_active: form.is_active };
      if (form.id) await api.update(form.id, payload);
      else await api.create(payload);
      toast.success(form.id ? "Data petugas berhasil diperbarui" : "Petugas berhasil ditambahkan");
      setForm(null);
      list.refetch();
    } catch (err) {
      toast.error("Gagal menyimpan data petugas: " + (err?.message || ""));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <ListLayout
        title="Daftar Petugas"
        description="Kelola anggota majelis dan panitera pada setiap wilayah kerja."
        createLabel="Tambah Petugas"
        canCreate={can("create")}
        onCreate={openCreate}
        toolbar={
          <Toolbar search={list.search} onSearch={list.onSearch}>
            {userWorkAreaIds.length !== 1 && (
              <Select
                value={workAreaFilter}
                onChange={(e) => {
                  setWorkAreaFilter(e.target.value);
                  list.setPage(1);
                }}
                className="h-9 w-44"
                aria-label="Filter wilayah"
              >
                <option value="">Semua wilayah</option>
                {selectableWorkAreas.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </Select>
            )}
            <Select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                list.setPage(1);
              }}
              className="h-9 w-48"
              aria-label="Filter peran"
            >
              <option value="">Semua peran</option>
              {OFFICER_ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </Select>
          </Toolbar>
        }
        pagination={{ meta: list.meta, page: list.page, perPage: list.perPage, onPageChange: list.setPage, onPerPageChange: list.setPerPage }}
      >
        <TableWrap>
          <Thead>
            <tr>
              <Th className="w-14">No</Th>
              <Th>Nama</Th>
              <Th>Peran</Th>
              <Th>Wilayah kerja</Th>
              <Th align="center">Status</Th>
              <Th align="right">Aksi</Th>
            </tr>
          </Thead>
          <tbody>
            {list.loading ? (
              <LoadingRows rows={list.perPage > 8 ? 8 : list.perPage} cols={6} />
            ) : list.data.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  <EmptyState icon={UserCheck} title="Belum ada petugas" description="Data yang Anda tambahkan akan tampil di sini." />
                </td>
              </tr>
            ) : (
              list.data.map((item, i) => (
                <Tr key={item.id}>
                  <Td className="text-faint">{rowNumber(list.meta, i)}</Td>
                  <Td>
                    <NameCell icon={Icon}>{item.name}</NameCell>
                  </Td>
                  <Td>
                    <Badge tone="neutral">{officerRoleLabel(item.role)}</Badge>
                  </Td>
                  <Td>
                    <WorkAreaBadge name={item.work_area_name} />
                  </Td>
                  <Td align="center">
                    <Badge tone={Number(item.is_active) ? "ok" : "neutral"} dot>
                      {Number(item.is_active) ? "Aktif" : "Nonaktif"}
                    </Badge>
                  </Td>
                  <Td align="right">
                    <RowActions
                      label="petugas"
                      canView={can("read")}
                      canEdit={can("update")}
                      canDelete={can("delete")}
                      onView={() => setViewing(item)}
                      onEdit={() => openEdit(item)}
                      onRemove={() => list.askRemove(item.id)}
                    />
                  </Td>
                </Tr>
              ))
            )}
          </tbody>
        </TableWrap>
      </ListLayout>

      {viewing && (
        <Modal title="Detail Petugas" icon={Icon} onClose={() => setViewing(null)}>
          <DetailRows
            onClose={() => setViewing(null)}
            hero={{ moduleCode: "officers", icon: UserCheck, title: viewing.name, subtitle: "Petugas persidangan" }}
            note="Anggota majelis atau panitera pada wilayah kerjanya. Petugas yang aktif muncul sebagai pilihan pada form persidangan."
            rows={[
              ["Peran", officerRoleLabel(viewing.role)],
              ["Wilayah kerja", viewing.work_area_name],
              ["Email", viewing.email ? <a href={`mailto:${viewing.email}`} className="hover:text-accent-ink hover:underline">{viewing.email}</a> : null],
              ["No. telepon", viewing.phone],
              ["Status", Number(viewing.is_active) ? "Aktif" : "Nonaktif"],
            ]}
          />
        </Modal>
      )}

      {form && (
        <Modal title={form.id ? "Ubah Petugas" : "Tambah Petugas"} icon={Icon} onClose={() => !saving && setForm(null)}>
          <FormShell onSubmit={handleSave} onCancel={() => setForm(null)} submitting={saving} note={FORM_NOTE}>
            <Field label="Wilayah kerja" required error={errors.work_area_id} hint="Wilayah kerja tempat petugas bertugas.">
              <Select value={form.work_area_id} onChange={(e) => setField("work_area_id", e.target.value)} disabled={saving} error={!!errors.work_area_id}>
                <option value="">-- Pilih wilayah kerja --</option>
                {selectableWorkAreas.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Peran" required error={errors.role} hint="Unsur majelis: pemerintah, konsumen, atau pelaku usaha. Menentukan kursi majelis yang bisa diisi petugas ini.">
              <Select value={form.role} onChange={(e) => setField("role", e.target.value)} disabled={saving} error={!!errors.role}>
                <option value="">-- Pilih peran --</option>
                {OFFICER_ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Nama lengkap" required error={errors.name} hint="Nama lengkap yang akan tercantum pada susunan majelis sidang.">
              <Input value={form.name} onChange={(e) => setField("name", e.target.value)} disabled={saving} error={!!errors.name} placeholder="Nama beserta gelar bila ada" />
            </Field>

            <Field label="Email (opsional)" error={errors.email} hint="Email petugas untuk keperluan koordinasi persidangan.">
              <Input type="email" value={form.email} onChange={(e) => setField("email", e.target.value)} disabled={saving} error={!!errors.email} placeholder="nama@example.com" />
            </Field>

            <Field label="No. telepon (opsional)" error={errors.phone} hint="Nomor telepon atau WhatsApp yang bisa dihubungi.">
              <Input inputMode="tel" value={form.phone} onChange={(e) => setField("phone", e.target.value)} disabled={saving} error={!!errors.phone} placeholder="081234567890" />
            </Field>

            <div className="flex items-center justify-between gap-4 rounded-card border border-line bg-subtle/50 p-3.5">
              <div>
                <p className="text-sm font-medium text-ink">Status aktif</p>
                <p className="mt-0.5 text-xs text-muted">Kalau aktif, petugas muncul sebagai pilihan pada form persidangan.</p>
              </div>
              <Switch checked={form.is_active} onChange={(v) => setField("is_active", v)} disabled={saving} label="Status aktif" />
            </div>
          </FormShell>
        </Modal>
      )}

      <ConfirmModal {...list.confirmProps} message="Apakah Anda yakin ingin menghapus petugas ini? Riwayat sidang yang sudah tercatat tidak berubah." />
    </>
  );
};

export default ListPage;
