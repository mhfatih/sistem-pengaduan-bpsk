import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import ConfirmModal from "../components/ConfirmModal";
import { create } from "../../modules/case/api";
import { useToast } from "./useToast";

// Buat pengaduan baru dari halaman mana pun: konfirmasi, draf dibuat, lalu ke langkah pertama. Taruh `createModal` di JSX
export const useCreateCase = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const confirmCreate = async () => {
    try {
      setCreating(true);
      const res = await create();
      const id = res?.data?.id;
      if (!id) throw new Error("ID pengaduan tidak ditemukan dalam respon server.");
      setOpen(false);
      navigate(`/cases/${id}/reporter`);
    } catch (err) {
      toast.error("Gagal membuat pengaduan baru: " + (err.message || "Terjadi kesalahan pada server"));
    } finally {
      setCreating(false);
    }
  };

  const createModal = (
    <ConfirmModal
      isOpen={open}
      title="Konfirmasi Tambah"
      message="Apakah Anda yakin ingin membuat pengaduan baru?"
      confirmText="Ya, Buat"
      variant="info"
      isLoading={creating}
      onConfirm={confirmCreate}
      onClose={() => setOpen(false)}
    />
  );

  return { askCreate: () => setOpen(true), createModal };
};
