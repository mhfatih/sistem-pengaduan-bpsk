import React from "react";
import { Modal } from "../../ui";
import { useModuleIcon } from "../hooks/useModuleIcon";

// Popup form tambah/ubah; ikon judul ikut ikon modul di menu kalau moduleCode diberikan. `flat` dipertahankan buat pemanggil lama
const SIZE_MAP = { md: "md", lg: "lg", xl: "xl" };

const FormModal = ({ title, icon, moduleCode, onClose, size = "md", description, children }) => {
  const Icon = useModuleIcon(moduleCode, icon);
  return (
    <Modal title={title} description={description} icon={Icon} onClose={onClose} size={SIZE_MAP[size] || "md"}>
      {children}
    </Modal>
  );
};

export default FormModal;
