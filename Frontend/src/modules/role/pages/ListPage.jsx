import React, { useState } from "react";
import { Shield } from "lucide-react";
import * as api from "../api";
import RoleForm from "../components/RoleForm";
import PermissionForm from "../components/PermissionForm";
import RolePermissionMatrix from "../components/RolePermissionMatrix";
import ConfirmModal from "../../../shared/components/ConfirmModal";
import { useAuth } from "../../../shared/hooks/useAuth";
import { useCrudList } from "../../../shared/hooks/useCrudList";
import { useModuleIcon } from "../../../shared/hooks/useModuleIcon";
import { useFetch } from "../../../shared/hooks/useFetch";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { Modal, Alert, PageLoading, PageError, TableWrap, Thead, Th, Tr, Td, EmptyState, LoadingRows, rowNumber } from "../../../ui";
import { ListLayout, Toolbar, RowActions, NameCell, DetailDialog } from "../../../ui/crud";

const NOTE = "Role menentukan menu dan tindakan yang boleh dilakukan pengguna. Satu pengguna boleh punya lebih dari satu role.";

// Popup tambah role (tanpa id) atau ubah role beserta hak aksesnya (dengan id); setelah role baru dibuat beralih ke mode ubah
const RoleDialog = ({ id, onClose, onCreated }) => {
  const isCreate = !id;
  const Icon = useModuleIcon("roles", Shield);
  const { data, loading, error, refetch } = useFetch(() => api.getById(id).then((res) => res.data), [id], {
    skip: isCreate,
    errorPrefix: "Gagal mengambil data role",
  });

  if (isCreate) {
    return (
      <Modal title="Tambah Role" icon={Icon} onClose={onClose}>
        <RoleForm isCreate note="Isi nama dan deskripsi role. Hak akses (menu dan tindakan yang boleh dilakukan) diatur setelah role dibuat." onSuccess={onCreated} onCancel={onClose} />
      </Modal>
    );
  }

  return (
    <Modal title="Ubah Role" icon={Icon} onClose={onClose} size="xl">
      {loading ? (
        <PageLoading text="Memuat data..." />
      ) : error ? (
        <PageError message={error} />
      ) : (
        <>
          <Alert tone="info">{NOTE}</Alert>
          <RoleForm roleId={id} roleData={data} onRefresh={refetch} onCancel={onClose} />
          <PermissionForm roleId={id} />
        </>
      )}
    </Modal>
  );
};

const ListPage = () => {
  usePageTitle("Daftar Role");
  const { permissions } = useAuth();
  const RowIcon = useModuleIcon("roles", Shield);
  const [viewing, setViewing] = useState(null);
  const [dialog, setDialog] = useState(null);

  const list = useCrudList({
    fetcher: ({ search, page, perPage }) => api.getAll(search, page, perPage),
    remover: api.remove,
    label: "role",
  });

  const can = (action) => permissions.includes(`roles.${action}`);

  return (
    <>
      <ListLayout
        title="Daftar Role"
        description="Kelola data role dan hak akses pengguna."
        createLabel="Tambah Role"
        canCreate={can("create")}
        onCreate={() => setDialog({ id: null })}
        toolbar={<Toolbar search={list.search} onSearch={list.onSearch} />}
        pagination={{ meta: list.meta, page: list.page, perPage: list.perPage, onPageChange: list.setPage, onPerPageChange: list.setPerPage }}
      >
        <TableWrap>
          <Thead>
            <tr>
              <Th className="w-14">No</Th>
              <Th>Nama role</Th>
              <Th>Deskripsi</Th>
              <Th align="right">Aksi</Th>
            </tr>
          </Thead>
          <tbody>
            {list.loading ? (
              <LoadingRows rows={list.perPage > 8 ? 8 : list.perPage} cols={4} />
            ) : list.data.length === 0 ? (
              <tr>
                <td colSpan={4}>
                  <EmptyState icon={Shield} title="Belum ada role" description="Data yang Anda tambahkan akan tampil di sini." />
                </td>
              </tr>
            ) : (
              list.data.map((item, i) => (
                <Tr key={item.id}>
                  <Td className="text-faint">{rowNumber(list.meta, i)}</Td>
                  <Td>
                    <NameCell icon={RowIcon}>{item.name}</NameCell>
                  </Td>
                  <Td className="max-w-md truncate text-muted">{item.description || "-"}</Td>
                  <Td align="right">
                    <RowActions
                      label="role"
                      canView={can("read")}
                      canEdit={can("update")}
                      canDelete={can("delete")}
                      onView={() => setViewing(item.id)}
                      onEdit={() => setDialog({ id: item.id })}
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
        <DetailDialog
          id={viewing}
          title="Detail Role"
          icon={Shield}
          moduleCode="roles"
          load={api.getById}
          errorPrefix="Gagal mengambil rincian role"
          size="xl"
          onClose={() => setViewing(null)}
          build={(d) => ({
            note: NOTE,
            hero: { title: d.name, subtitle: "Role pengguna" },
            rows: [["Deskripsi", d.description]],
            extra: (
              <div className="space-y-2 pt-1">
                <p className="text-sm font-semibold text-ink">Hak akses</p>
                <RolePermissionMatrix roleId={viewing} />
              </div>
            ),
          })}
        />
      )}

      {dialog && (
        <RoleDialog
          id={dialog.id}
          onClose={() => {
            setDialog(null);
            list.refetch();
          }}
          onCreated={(newId) => {
            list.refetch();
            setDialog(newId ? { id: newId } : null);
          }}
        />
      )}

      <ConfirmModal {...list.confirmProps} />
    </>
  );
};

export default ListPage;
