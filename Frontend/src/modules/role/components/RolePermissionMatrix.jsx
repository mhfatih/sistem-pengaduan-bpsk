import React, { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { getPermissions, getRolePermissions } from "../api";
import { moduleLabel } from "../../../shared/utils/moduleLabel";
import { PageLoading, PageError } from "../../../ui";

const ACTIONS = [
  { key: "create", label: "Tambah" },
  { key: "read", label: "Lihat" },
  { key: "update", label: "Ubah" },
  { key: "delete", label: "Hapus" },
];

// Matriks hak akses role (hanya baca): tanda centang hijau = diizinkan, tanda silang = tidak diizinkan.
const RolePermissionMatrix = ({ roleId }) => {
  const [modules, setModules] = useState(null);
  const [granted, setGranted] = useState(new Set());
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([getPermissions(1, 200), getRolePermissions(roleId)])
      .then(([permRes, roleRes]) => {
        if (!active) return;
        const byModule = {};
        (permRes.data || []).forEach((perm) => {
          const mod = perm.module_name || "Lainnya";
          const type = perm.name.split(".")[1] || perm.name;
          (byModule[mod] = byModule[mod] || { name: mod, permissions: {} }).permissions[type] = perm.id;
        });
        setModules(Object.values(byModule));
        setGranted(new Set((roleRes.data || []).map((rp) => rp.permission_id)));
      })
      .catch((err) => active && setError(err.message || "Gagal memuat hak akses"));
    return () => {
      active = false;
    };
  }, [roleId]);

  if (error) return <PageError message={error} />;
  if (!modules) return <PageLoading text="Memuat hak akses..." />;

  return (
    <div className="overflow-x-auto rounded-card border border-line">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="border-b border-line bg-subtle/60">
          <tr>
            <th className="w-2/5 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted">Modul / fitur</th>
            {ACTIONS.map((a) => (
              <th key={a.key} className="px-3 py-2 text-center text-xs font-semibold uppercase tracking-wide text-muted">
                {a.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {modules.map((mod) => (
            <tr key={mod.name} className="border-b border-line last:border-0">
              <td className="px-3 py-2 font-medium text-ink">{moduleLabel(mod.name)}</td>
              {ACTIONS.map((a) => {
                const id = mod.permissions[a.key];
                const allowed = id && granted.has(id);
                return (
                  <td key={a.key} className="px-3 py-2 text-center">
                    <span className={`inline-flex h-5 w-5 items-center justify-center rounded-full ${allowed ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad"}`}>
                      {allowed ? <Check size={13} strokeWidth={3} /> : <X size={13} strokeWidth={3} />}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default RolePermissionMatrix;
