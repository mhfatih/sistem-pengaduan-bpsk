import React from "react";
import { Eye, Pencil, Trash2, Plus, Save } from "lucide-react";
import { Page, PageHeader, PageLoading, PageError, Alert } from "./Layout";
import Card from "./Card";
import Button, { IconButton } from "./Button";
import Modal from "./Modal";
import { SearchInput } from "./Field";
import { Pagination } from "./Table";
import DetailRows from "../shared/components/DetailRows";
import { useFetch } from "../shared/hooks/useFetch";
import { useModuleIcon } from "../shared/hooks/useModuleIcon";
import { cn } from "./cn";

// Kerangka halaman daftar data: kepala halaman (judul + tombol tambah), kartu berisi bilah alat, tabel, dan pagination.
export const ListLayout = ({ title, description, createLabel, canCreate, onCreate, tabs, toolbar, pagination, children, width = "6xl" }) => (
  <Page width={width}>
    <PageHeader
      title={title}
      description={description}
      actions={canCreate && onCreate && <Button variant="primary" icon={Plus} onClick={onCreate}>{createLabel}</Button>}
    />
    <Card className="overflow-hidden">
      {tabs && <div className="border-b border-line px-4 py-3">{tabs}</div>}
      {toolbar}
      {children}
      {pagination && <Pagination {...pagination} />}
    </Card>
  </Page>
);

// Bilah alat di atas tabel: filter di kiri, pencarian di kanan.
export const Toolbar = ({ search, onSearch, placeholder = "Cari data...", children }) => (
  <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
    <div className="flex flex-wrap items-center gap-3">{children}</div>
    {onSearch && <SearchInput value={search} onChange={(e) => onSearch(e.target.value)} placeholder={placeholder} className="w-full sm:w-72" />}
  </div>
);

// Tombol aksi di baris tabel: lihat, ubah, hapus sesuai izin.
export const RowActions = ({ canView, canEdit, canDelete, onView, onEdit, onRemove, label }) => {
  if (!canView && !canEdit && !canDelete) return <span className="text-xs italic text-faint">Tidak ada akses</span>;
  return (
    <div className="flex items-center justify-end gap-0.5">
      {canView && <IconButton icon={Eye} tone="accent" label={`Detail ${label}`} onClick={onView} />}
      {canEdit && <IconButton icon={Pencil} tone="warn" label={`Ubah ${label}`} onClick={onEdit} />}
      {canDelete && <IconButton icon={Trash2} tone="danger" label={`Hapus ${label}`} onClick={onRemove} />}
    </div>
  );
};

export const NameCell = ({ icon: Icon, children, sub }) => (
  <div className="flex items-center gap-3">
    {Icon && (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
        <Icon size={15} />
      </span>
    )}
    <div className="min-w-0">
      <p className="truncate font-medium text-ink">{children}</p>
      {sub && <p className="truncate text-xs text-muted">{sub}</p>}
    </div>
  </div>
);

// Popup tambah/ubah: mengambil data (bila edit) lalu merender form lewat `children(data)`.
export const FormDialog = ({ id, title, icon, moduleCode, load, errorPrefix, onClose, size = "md", children }) => {
  const isCreate = !id;
  const Icon = useModuleIcon(moduleCode, icon);
  const { data, loading, error } = useFetch(() => load(id).then((res) => res.data), [id], { skip: isCreate, errorPrefix });
  return (
    <Modal title={title} icon={Icon} onClose={onClose} size={size}>
      {!isCreate && loading ? <PageLoading text="Memuat data..." /> : error ? <PageError message={error} /> : children(data, isCreate)}
    </Modal>
  );
};

// Popup rincian (hanya baca) yang mengambil data lalu merender DetailRows lewat `build(data)`.
export const DetailDialog = ({ id, title, icon, moduleCode, load, errorPrefix, onClose, size = "md", build }) => {
  const Icon = useModuleIcon(moduleCode, icon);
  const { data, loading, error } = useFetch(() => load(id).then((res) => res.data), [id], { skip: !id, errorPrefix });
  const view = !loading && !error && data ? build(data) : null;
  return (
    <Modal title={title} icon={Icon} onClose={onClose} size={size}>
      {loading ? (
        <PageLoading text="Memuat data..." />
      ) : error ? (
        <PageError message={error} />
      ) : view ? (
        <DetailRows onClose={onClose} hero={{ moduleCode, icon, ...view.hero }} note={view.note} rows={view.rows}>
          {view.extra}
        </DetailRows>
      ) : null}
    </Modal>
  );
};

// Pembungkus form di dalam popup: galat umum di atas, isi, lalu tombol Batal/Simpan di bawah.
export const FormShell = ({ onSubmit, onCancel, submitting, error, note, children, submitLabel = "Simpan", className }) => (
  <form onSubmit={onSubmit} className={cn("space-y-4", className)} noValidate>
    {note && <Alert tone="info">{note}</Alert>}
    {error && <Alert tone="bad">{error}</Alert>}
    {children}
    <div className="flex justify-end gap-2 border-t border-line pt-4">
      <Button onClick={onCancel} disabled={submitting}>Batal</Button>
      <Button type="submit" variant="primary" icon={Save} loading={submitting}>
        {submitting ? "Menyimpan..." : submitLabel}
      </Button>
    </div>
  </form>
);

export const FormSection = ({ title, icon: Icon, children }) => (
  <fieldset className="space-y-3">
    <legend className="flex items-center gap-2 pb-1 text-xs font-semibold uppercase tracking-wide text-muted">
      {Icon && <Icon size={14} />} {title}
    </legend>
    {children}
  </fieldset>
);
