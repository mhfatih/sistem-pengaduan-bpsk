import React, { useEffect, useState, useCallback } from "react";
import * as api from "../api";
import MenuDragDrop from "../components/MenuDragDrop";
import LoadingOverlay from "../../../shared/components/LoadingOverlay";
import ConfirmModal from "../../../shared/components/ConfirmModal";
import { useAuth } from "../../../shared/hooks/useAuth";
import { useToast } from "../../../shared/hooks/useToast";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { Page, PageHeader, PageLoading } from "../../../ui";

const MenuPage = () => {
  usePageTitle("Daftar Menu");
  const { permissions: userPermissions } = useAuth();
  const toast = useToast();
  const [modules, setModules] = useState([]);
  const [flatMenus, setFlatMenus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState({ title: "", message: "" });

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedMenuId, setSelectedMenuId] = useState(null);

  const triggerNavigationUpdate = () => {
    window.dispatchEvent(new Event("navigation-updated"));
  };

  const fetchAllData = useCallback(async () => {
    try {
      setLoading(true);
      const [modulesRes, menusRes] = await Promise.all([
        api.getModules(1, 100),
        api.getAll(1, 100)
      ]);

      setModules(modulesRes?.data || modulesRes || []);
      setFlatMenus(menusRes?.data || menusRes || []);
    } catch (err) {
      console.error(err);
      toast.error("Gagal memuat data menu navigasi.");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const buildMenuTree = (items) => {
    const map = {};
    const roots = [];

    items.forEach((item) => {
      map[item.id] = { ...item, children: [] };
    });

    items.forEach((item) => {
      if (item.parent_id && map[item.parent_id]) {
        map[item.parent_id].children.push(map[item.id]);
      } else {
        roots.push(map[item.id]);
      }
    });

    return roots;
  };

  const handleAddModuleToMenu = async (moduleId, parentId = null, position = "child", targetMenuId = null) => {
    try {
      setActionLoading(true);
      setLoadingMessage({
        title: "Menambahkan Modul...",
        message: "Mohon tunggu sebentar, modul sedang ditambahkan ke navigasi."
      });

      let sortOrder = flatMenus.length + 1;

      if (targetMenuId && (position === "before" || position === "after")) {
        const target = flatMenus.find((m) => String(m.id) === String(targetMenuId));
        if (target) {
          sortOrder = position === "before" ? Math.max(1, (target.sort_order || 1) - 1) : (target.sort_order || 1) + 1;
        }
      }

      const payload = {
        module_id: moduleId,
        parent_id: parentId,
        sort_order: sortOrder
      };

      await api.create(payload);
      await fetchAllData();
      triggerNavigationUpdate();
    } catch (err) {
      toast.error("Gagal menambahkan modul ke menu: " + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleMoveMenuItem = async (menuId, newParentId, position = "child", targetMenuId = null) => {
    try {
      setActionLoading(true);
      setLoadingMessage({
        title: "Memperbarui Posisi Menu...",
        message: "Mohon tunggu sebentar, tata letak menu sedang disimpan."
      });

      const targetMenu = flatMenus.find((m) => String(m.id) === String(menuId));
      if (!targetMenu) return;

      let sortOrder = targetMenu.sort_order || 1;

      if (targetMenuId && (position === "before" || position === "after")) {
        const refMenu = flatMenus.find((m) => String(m.id) === String(targetMenuId));
        if (refMenu) {
          sortOrder = position === "before" ? Math.max(1, (refMenu.sort_order || 1) - 1) : (refMenu.sort_order || 1) + 1;
        }
      }

      const payload = {
        module_id: targetMenu.module_id,
        parent_id: newParentId,
        sort_order: sortOrder
      };

      await api.update(menuId, payload);
      await fetchAllData();
      triggerNavigationUpdate();
    } catch (err) {
      toast.error("Gagal memperbarui posisi menu: " + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenDeleteModal = (id) => {
    setSelectedMenuId(id);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!selectedMenuId) return;

    try {
      setActionLoading(true);
      setLoadingMessage({
        title: "Menghapus Menu...",
        message: "Mohon tunggu sebentar, menu sedang dikeluarkan dari navigasi."
      });

      await api.remove(selectedMenuId);
      setDeleteModalOpen(false);
      setSelectedMenuId(null);
      await fetchAllData();
      triggerNavigationUpdate();
      toast.success("Menu berhasil dihapus");
    } catch (err) {
      toast.error("Gagal menghapus menu: " + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const treeMenus = buildMenuTree(flatMenus);

  return (
    <>
      {/* Overlay loading untuk proses aksi (tambah / pindah / hapus) */}
      <LoadingOverlay show={actionLoading} title={loadingMessage.title} message={loadingMessage.message} />

      <ConfirmModal
        isOpen={deleteModalOpen}
        title="Keluarkan Menu"
        message="Apakah Anda yakin ingin mengeluarkan menu ini dari navigasi?"
        confirmText="Ya, hapus"
        cancelText="Batal"
        variant="danger"
        isLoading={actionLoading}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteModalOpen(false)}
      />

      <Page>
        <PageHeader title="Daftar Menu" description="Atur tata letak hierarki navigasi menu dengan cara menyeret dan melepas (drag and drop)." />

        {loading ? (
          <PageLoading text="Memuat struktur navigasi menu..." />
        ) : (
          <MenuDragDrop
            modules={modules}
            treeMenus={treeMenus}
            onAddModuleToMenu={handleAddModuleToMenu}
            onMoveMenuItem={handleMoveMenuItem}
            onRemoveMenu={handleOpenDeleteModal}
            userPermissions={userPermissions}
          />
        )}
      </Page>
    </>
  );
};

export default MenuPage;
