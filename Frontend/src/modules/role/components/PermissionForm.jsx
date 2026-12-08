import React, { useState, useEffect, useCallback } from "react";
import { Shield, Save } from "lucide-react";
import { getPermissions, getRolePermissions, updateRolePermissionsBulk } from "../api";
import ConfirmModal from "../../../shared/components/ConfirmModal";
import { useToast } from "../../../shared/hooks/useToast";
import { moduleLabel } from "../../../shared/utils/moduleLabel";
import { Button, Alert, PageLoading, checkboxClass, cn } from "../../../ui";

const TYPES = ["create", "read", "update", "delete"];
const TYPE_LABEL = { create: "Tambah", read: "Lihat", update: "Ubah", delete: "Hapus" };

const PermissionForm = ({ roleId }) => {
  const toast = useToast();
  const [modules, setModules] = useState([]);
  const [selected, setSelected] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const loadPermissionData = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(null);

      const masterPermRes = await getPermissions(1, 200);
      const grouped = {};
      (masterPermRes.data || []).forEach((perm) => {
        const modName = perm.module_name || "Lainnya";
        const type = perm.name.split(".")[1] || perm.name;
        (grouped[modName] = grouped[modName] || { name: modName, permissions: {} }).permissions[type] = perm.id;
      });
      setModules(Object.values(grouped));

      if (roleId) {
        const rolePermRes = await getRolePermissions(roleId);
        const initial = {};
        (rolePermRes.data || []).forEach((rp) => {
          if (rp.permission_id) initial[rp.permission_id] = true;
        });
        setSelected(initial);
      }
    } catch (err) {
      console.error("Gagal memuat data hak akses:", err);
      setLoadError(err.message || "Gagal memuat data hak akses");
    } finally {
      setLoading(false);
    }
  }, [roleId]);

  useEffect(() => {
    loadPermissionData();
  }, [loadPermissionData]);

  const allIds = modules.flatMap((mod) => Object.values(mod.permissions));
  const isAllSelected = allIds.length > 0 && allIds.every((id) => selected[id]);

  const toggleOne = (id) => setSelected((prev) => ({ ...prev, [id]: !prev[id] }));

  const toggleRow = (perms, rowAllSelected) => {
    setSelected((prev) => {
      const next = { ...prev };
      Object.values(perms).forEach((id) => {
        next[id] = !rowAllSelected;
      });
      return next;
    });
  };

  const toggleAll = () => {
    if (isAllSelected) setSelected({});
    else setSelected(Object.fromEntries(allIds.map((id) => [id, true])));
  };

  const handleConfirmSave = async () => {
    try {
      setSubmitting(true);
      const items = Object.keys(selected)
        .filter((id) => selected[id])
        .map((id) => ({ permission_id: id }));
      await updateRolePermissionsBulk(roleId, { items });
      window.dispatchEvent(new Event("navigation-updated"));
      setIsConfirmOpen(false);
      toast.success("Hak akses berhasil diperbarui");
    } catch (err) {
      toast.error("Gagal memperbarui hak akses: " + (err.message || "Terjadi kesalahan server"));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageLoading text="Memuat matriks hak akses..." />;

  // Form nggak ditampilkan kalau gagal memuat, biar admin nggak menimpa hak akses dengan data kosong
  if (loadError) {
    return (
      <Alert tone="bad" title="Gagal memuat data hak akses" action={<Button size="xs" onClick={loadPermissionData}>Coba lagi</Button>}>
        {loadError}
      </Alert>
    );
  }

  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setIsConfirmOpen(true);
        }}
        className="space-y-3 rounded-card border border-line p-4"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Shield size={16} className="text-accent" /> Pengaturan hak akses
        </div>

        <div className="overflow-x-auto rounded-card border border-line">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-line bg-subtle/60">
              <tr>
                <th className="w-2/5 px-3 py-2">
                  <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold uppercase tracking-wide text-muted">
                    <input type="checkbox" checked={isAllSelected} onChange={toggleAll} disabled={submitting} className={checkboxClass} />
                    Modul / fitur
                  </label>
                </th>
                {TYPES.map((t) => (
                  <th key={t} className="px-3 py-2 text-center text-xs font-semibold uppercase tracking-wide text-muted">
                    {TYPE_LABEL[t]}
                  </th>
                ))}
                <th className="w-24 px-3 py-2 text-center text-xs font-semibold uppercase tracking-wide text-muted">Semua</th>
              </tr>
            </thead>
            <tbody>
              {modules.map((mod) => {
                const rowAll = Object.values(mod.permissions).every((id) => selected[id]);
                return (
                  <tr key={mod.name} className="border-b border-line transition-colors last:border-0 hover:bg-subtle/50">
                    <td className="px-3 py-2 font-medium text-ink">{moduleLabel(mod.name)}</td>
                    {TYPES.map((type) => {
                      const id = mod.permissions[type];
                      return (
                        <td key={type} className="px-3 py-2 text-center">
                          {id ? (
                            <input type="checkbox" checked={!!selected[id]} onChange={() => toggleOne(id)} disabled={submitting} className={checkboxClass} />
                          ) : (
                            <span className="font-mono text-xs text-faint">-</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="px-3 py-2 text-center">
                      <input type="checkbox" checked={rowAll} onChange={() => toggleRow(mod.permissions, rowAll)} disabled={submitting} className={cn(checkboxClass)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end">
          <Button type="submit" variant="primary" icon={Save} loading={submitting}>
            {submitting ? "Menyimpan..." : "Simpan hak akses"}
          </Button>
        </div>
      </form>

      <ConfirmModal
        isOpen={isConfirmOpen}
        title="Konfirmasi hak akses"
        message="Apakah Anda yakin ingin memperbarui konfigurasi hak akses untuk role ini?"
        confirmText="Ya, simpan"
        variant="info"
        isLoading={submitting}
        onConfirm={handleConfirmSave}
        onClose={() => setIsConfirmOpen(false)}
      />
    </>
  );
};

export default PermissionForm;
