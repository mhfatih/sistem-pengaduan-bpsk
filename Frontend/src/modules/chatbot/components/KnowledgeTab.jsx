import { useCallback, useEffect, useState } from "react";
import { BookOpen } from "lucide-react";
import * as api from "../api";
import TextBox from "./TextBox";
import ConfirmModal from "../../../shared/components/ConfirmModal";
import DetailRows from "../../../shared/components/DetailRows";
import { useAuth } from "../../../shared/hooks/useAuth";
import { useToast } from "../../../shared/hooks/useToast";
import { useModuleIcon } from "../../../shared/hooks/useModuleIcon";
import { Modal, Field, Input, Textarea, Switch, Badge, Select, TableWrap, Thead, Th, Tr, Td, EmptyState, LoadingRows, rowNumber } from "../../../ui";
import { ListLayout, Toolbar, RowActions, NameCell, FormShell } from "../../../ui/crud";

const EMPTY_FORM = { id: null, title: "", content: "", keywords: "", is_active: true };
const FORM_NOTE = "Chatbot hanya menjawab dari informasi yang aktif di daftar ini. Perubahan langsung berlaku setelah disimpan.";

const KnowledgeTab = ({ tabs, draft, onDraftUsed }) => {
  const toast = useToast();
  const { permissions } = useAuth();
  const Icon = useModuleIcon("chatbot", BookOpen);
  const can = (action) => permissions.includes(`chatbot.${action}`);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [form, setForm] = useState(null); // null = popup tertutup
  const [viewing, setViewing] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [removeId, setRemoveId] = useState(null);
  const [removing, setRemoving] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const res = await api.getKnowledge();
      setItems(res.data || []);
    } catch {
      toast.error("Gagal mengambil data informasi chatbot");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!draft) return;
    setErrors({});
    setForm({ ...EMPTY_FORM, ...draft });
    onDraftUsed();
  }, [draft, onDraftUsed]);

  const keyword = search.trim().toLowerCase();
  const filtered = items.filter(
    (i) =>
      (!activeFilter || String(Number(i.is_active)) === activeFilter) &&
      (!keyword || `${i.code} ${i.title} ${i.content} ${i.keywords || ""}`.toLowerCase().includes(keyword))
  );
  // Seluruh informasi dimuat sekaligus, jadi halaman dibagi di peramban.
  const lastPage = Math.max(1, Math.ceil(filtered.length / perPage));
  const currentPage = Math.min(page, lastPage);
  const meta = { total: filtered.length, per_page: perPage, current_page: currentPage, last_page: lastPage };
  const visible = filtered.slice((currentPage - 1) * perPage, currentPage * perPage);

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  };

  const openCreate = () => {
    setErrors({});
    setForm(EMPTY_FORM);
  };
  const openEdit = (item) => {
    setErrors({});
    setForm({ id: item.id, title: item.title, content: item.content, keywords: item.keywords || "", is_active: !!Number(item.is_active) });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!form.title.trim()) newErrors.title = "Judul wajib diisi";
    if (!form.content.trim()) newErrors.content = "Isi informasi wajib diisi";
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    try {
      setSaving(true);
      const payload = { title: form.title, content: form.content, keywords: form.keywords, is_active: form.is_active ? 1 : 0 };
      if (form.id) await api.updateKnowledge(form.id, payload);
      else await api.createKnowledge(payload);
      toast.success(form.id ? "Informasi berhasil diperbarui" : "Informasi berhasil ditambahkan");
      setForm(null);
      fetchData();
    } catch (err) {
      toast.error("Gagal menyimpan informasi: " + (err?.message || ""));
    } finally {
      setSaving(false);
    }
  };

  const confirmRemove = async () => {
    try {
      setRemoving(true);
      await api.removeKnowledge(removeId);
      setRemoveId(null);
      toast.success("Informasi berhasil dihapus");
      fetchData();
    } catch (err) {
      toast.error("Gagal menghapus informasi: " + (err?.message || ""));
    } finally {
      setRemoving(false);
    }
  };

  return (
    <>
      <ListLayout
        title="Chatbot"
        description="Kelola informasi yang dipakai Asisten BPSK untuk menjawab, tanpa membuka n8n."
        createLabel="Tambah Informasi"
        canCreate={can("create")}
        onCreate={openCreate}
        tabs={tabs}
        toolbar={
          <Toolbar
            search={search}
            onSearch={(value) => {
              setSearch(value);
              setPage(1);
            }}
          >
            <Select
              value={activeFilter}
              onChange={(e) => {
                setActiveFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 w-48"
              aria-label="Filter status"
            >
              <option value="">Semua status</option>
              <option value="1">Aktif</option>
              <option value="0">Nonaktif</option>
            </Select>
          </Toolbar>
        }
        pagination={{
          meta: loading ? null : meta,
          page: currentPage,
          perPage,
          onPageChange: setPage,
          onPerPageChange: (n) => {
            setPerPage(n);
            setPage(1);
          },
        }}
      >
        <TableWrap>
          <Thead>
            <tr>
              <Th className="w-12">No</Th>
              <Th>Informasi</Th>
              <Th>Kode</Th>
              <Th align="center">Status</Th>
              <Th align="right">Aksi</Th>
            </tr>
          </Thead>
          <tbody>
            {loading ? (
              <LoadingRows rows={8} cols={5} />
            ) : visible.length === 0 ? (
              <tr>
                <td colSpan={5}>
                  <EmptyState icon={BookOpen} title="Belum ada informasi" description="Data yang Anda tambahkan akan tampil di sini." />
                </td>
              </tr>
            ) : (
              visible.map((item, i) => (
                <Tr key={item.id} onClick={can("read") ? () => setViewing(item) : undefined}>
                  <Td className="text-faint">{rowNumber(meta, i)}</Td>
                  <Td className="w-full max-w-0">
                    <NameCell icon={Icon} sub={item.content}>
                      {item.title}
                    </NameCell>
                  </Td>
                  <Td>
                    <Badge tone="neutral">{item.code}</Badge>
                  </Td>
                  <Td align="center">
                    <Badge tone={Number(item.is_active) ? "ok" : "neutral"} dot>
                      {Number(item.is_active) ? "Aktif" : "Nonaktif"}
                    </Badge>
                  </Td>
                  <Td align="right" onClick={(e) => e.stopPropagation()}>
                    <RowActions
                      label="informasi"
                      canView={can("read")}
                      canEdit={can("update")}
                      canDelete={can("delete")}
                      onView={() => setViewing(item)}
                      onEdit={() => openEdit(item)}
                      onRemove={() => setRemoveId(item.id)}
                    />
                  </Td>
                </Tr>
              ))
            )}
          </tbody>
        </TableWrap>
      </ListLayout>

      {viewing && (
        <Modal title="Detail Informasi" icon={Icon} size="lg" onClose={() => setViewing(null)}>
          <DetailRows
            onClose={() => setViewing(null)}
            hero={{ moduleCode: "chatbot", icon: BookOpen, title: viewing.title }}
            rows={[
              ["Kode", <Badge tone="neutral">{viewing.code}</Badge>],
              [
                "Status",
                <Badge tone={Number(viewing.is_active) ? "ok" : "neutral"} dot>
                  {Number(viewing.is_active) ? "Aktif" : "Nonaktif"}
                </Badge>,
              ],
              ["Kata kunci", viewing.keywords],
            ]}
          >
            <TextBox label="Isi informasi" text={viewing.content} points />
          </DetailRows>
        </Modal>
      )}

      {form && (
        <Modal title={form.id ? "Ubah Informasi" : "Tambah Informasi"} icon={Icon} size="lg" onClose={() => !saving && setForm(null)}>
          <FormShell onSubmit={handleSave} onCancel={() => setForm(null)} submitting={saving} note={FORM_NOTE}>
              <Field label="Judul" required error={errors.title} hint="Topik informasi. Kata pada judul diberi bobot lebih saat pencarian.">
                <Input value={form.title} maxLength={150} onChange={(e) => setField("title", e.target.value)} disabled={saving} error={!!errors.title} placeholder="Contoh: Biaya pengaduan" />
              </Field>

              <Field label="Isi informasi" required error={errors.content} hint="Tulis lengkap dan jelas, memakai kata yang biasa dipakai masyarakat saat bertanya.">
                <Textarea rows={9} value={form.content} maxLength={5000} onChange={(e) => setField("content", e.target.value)} disabled={saving} error={!!errors.content} />
              </Field>

              <Field label="Kata kunci (opsional)" hint="Pisahkan dengan koma. Isi untuk topik baru agar pertanyaannya tidak dianggap di luar topik, mis. cicilan, leasing.">
                <Input value={form.keywords} maxLength={500} onChange={(e) => setField("keywords", e.target.value)} disabled={saving} />
              </Field>

              <div className="flex items-center justify-between gap-4 rounded-card border border-line bg-subtle/50 p-3.5">
                <div>
                  <p className="text-sm font-medium text-ink">Status aktif</p>
                  <p className="mt-0.5 text-xs text-muted">Kalau nonaktif, chatbot tidak memakai informasi ini.</p>
                </div>
                <Switch checked={form.is_active} onChange={(v) => setField("is_active", v)} disabled={saving} label="Status aktif" />
              </div>
          </FormShell>
        </Modal>
      )}

      <ConfirmModal
        isOpen={removeId != null}
        title="Hapus informasi"
        message="Apakah Anda yakin ingin menghapus informasi ini? Chatbot tidak akan memakainya lagi."
        confirmText="Ya, hapus"
        variant="danger"
        isLoading={removing}
        onConfirm={confirmRemove}
        onClose={() => !removing && setRemoveId(null)}
      />
    </>
  );
};

export default KnowledgeTab;
