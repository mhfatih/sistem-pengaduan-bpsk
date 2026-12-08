import React, { useMemo } from "react";
import { Shield } from "lucide-react";
import { updateBulkRoles } from "../api";
import { useToast } from "../../../shared/hooks/useToast";
import AccessPicker from "./AccessPicker";

// Role pengguna: minimal satu role wajib terpilih.
const RoleForm = ({ userId, availableRoles, userRoles, onRefresh }) => {
  const toast = useToast();
  const options = useMemo(() => availableRoles.map((r) => ({ id: r.id, name: r.name || r.role_name })), [availableRoles]);
  const initialIds = useMemo(() => userRoles.map((item) => item.role_id), [userRoles]);

  return (
    <AccessPicker
      icon={Shield}
      title="Otoritas role"
      label="Pilih kelompok akses"
      placeholder="-- Pilih dan tambahkan role --"
      hint="Role menentukan menu dan tindakan yang boleh dilakukan pengguna. Satu pengguna boleh punya lebih dari satu role."
      options={options}
      initialIds={initialIds}
      tone="accent"
      minimum={1}
      minimumMessage="Pengguna wajib memiliki minimal 1 role."
      saveLabel="Simpan role"
      emptyText="Belum ada role dipilih."
      onSave={async (ids) => {
        try {
          await updateBulkRoles(userId, ids);
          toast.success("Role pengguna berhasil diperbarui");
          onRefresh();
        } catch (err) {
          toast.error("Gagal memperbarui role: " + err.message);
        }
      }}
    />
  );
};

export default RoleForm;
