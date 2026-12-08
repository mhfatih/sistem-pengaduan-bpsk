import React, { useEffect, useState } from "react";
import { Users, UserCog } from "lucide-react";
import * as api from "../api";
import UserForm from "../components/UserForm";
import RoleForm from "../components/RoleForm";
import WorkAreaForm from "../components/WorkAreaForm";
import ConfirmModal from "../../../shared/components/ConfirmModal";
import { useAuth } from "../../../shared/hooks/useAuth";
import { useCrudList } from "../../../shared/hooks/useCrudList";
import { useFetch } from "../../../shared/hooks/useFetch";
import { useModuleIcon } from "../../../shared/hooks/useModuleIcon";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { formatShortDate } from "../../../shared/utils/dateFormat";
import { Modal, Alert, Badge, Select, PageLoading, PageError, TableWrap, Thead, Th, Tr, Td, EmptyState, LoadingRows, rowNumber } from "../../../ui";
import { ListLayout, Toolbar, RowActions, NameCell, DetailDialog } from "../../../ui/crud";

const VIEW_NOTE = "Akun pengguna beserta role dan wilayah kerjanya. Role menentukan menu dan tindakan yang boleh dilakukan.";

// Data satu pengguna beserta pilihan role/wilayah dan yang sudah dimilikinya.
const loadUserBundle = async (id) => {
  const [userRes, rolesRes, workAreasRes, userRolesRes, userWorkAreasRes] = await Promise.all([
    api.getById(id),
    api.getRoles(1, 999),
    api.getWorkAreas(1, 999),
    api.getUserRoles(id),
    api.getUserWorkAreas(id),
  ]);
  return {
    user: userRes.data,
    availableRoles: rolesRes.data || [],
    availableWorkAreas: workAreasRes.data || [],
    userRoles: userRolesRes.data || [],
    userWorkAreas: userWorkAreasRes.data || [],
  };
};

// Popup tambah pengguna (tanpa id) atau ubah profil, role, dan wilayah (dengan id); setelah dibuat beralih ke mode ubah
const UserDialog = ({ id, onClose, onCreated }) => {
  const isCreate = !id;
  const Icon = useModuleIcon("users", UserCog);
  const { data, loading, error, refetch } = useFetch(() => loadUserBundle(id), [id], { skip: isCreate, errorPrefix: "Gagal mengambil data pengguna" });

  if (isCreate) {
    return (
      <Modal title="Tambah Pengguna" icon={Icon} onClose={onClose}>
        <UserForm isCreate onSuccess={onCreated} onCancel={onClose} />
      </Modal>
    );
  }

  const { user, availableRoles = [], availableWorkAreas = [], userRoles = [], userWorkAreas = [] } = data || {};

  return (
    <Modal title="Ubah Pengguna" icon={Icon} onClose={onClose} size="2xl">
      {loading ? (
        <PageLoading text="Memuat data..." />
      ) : error ? (
        <PageError message={error} />
      ) : (
        <>
          <Alert tone="info">Kelola profil, role, dan wilayah kerja pengguna. Role menentukan menu dan tindakan yang boleh dilakukan.</Alert>
          <UserForm userId={id} userData={user} onRefresh={refetch} />
          <div className="grid items-stretch gap-4 md:grid-cols-2">
            <RoleForm userId={id} availableRoles={availableRoles} userRoles={userRoles} onRefresh={refetch} />
            <WorkAreaForm userId={id} availableWorkAreas={availableWorkAreas} userWorkAreas={userWorkAreas} onRefresh={refetch} />
          </div>
        </>
      )}
    </Modal>
  );
};

const ListPage = () => {
  usePageTitle("Daftar Pengguna");
  const { permissions } = useAuth();
  const RowIcon = useModuleIcon("users", Users);
  const [viewing, setViewing] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [roleId, setRoleId] = useState("");
  const [workAreaId, setWorkAreaId] = useState("");
  const [sort, setSort] = useState("newest");
  const [roleOptions, setRoleOptions] = useState([]);
  const [workAreaOptions, setWorkAreaOptions] = useState([]);

  const list = useCrudList({
    fetcher: async ({ search, page, perPage, roleId: rid, workAreaId: gid, sort: order }) => {
      const res = await api.getAll(search, rid, gid, page, perPage, order);
      const raw = res?.data || res;
      return { data: Array.isArray(raw) ? raw : [], meta: res?.meta || null };
    },
    remover: api.remove,
    label: "pengguna",
    extra: { roleId, workAreaId, sort },
  });

  // Pilihan filter role dan wilayah
  useEffect(() => {
    let mounted = true;
    Promise.all([api.getRoles(1, 100).catch(() => null), api.getWorkAreas(1, 100).catch(() => null)]).then(([rolesRes, workAreasRes]) => {
      if (!mounted) return;
      const roles = rolesRes?.data || rolesRes;
      const work_areas = workAreasRes?.data || workAreasRes;
      setRoleOptions(Array.isArray(roles) ? roles : []);
      setWorkAreaOptions(Array.isArray(work_areas) ? work_areas : []);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const can = (action) => Array.isArray(permissions) && permissions.includes(`users.${action}`);

  return (
    <>
      <ListLayout
        title="Daftar Pengguna"
        description="Kelola data hak akses, profil, dan wilayah kerja pengguna sistem."
        createLabel="Tambah Pengguna"
        canCreate={can("create")}
        onCreate={() => setDialog({ id: null })}
        toolbar={
          <Toolbar search={list.search} onSearch={list.onSearch}>
            <Select
              value={roleId}
              onChange={(e) => {
                setRoleId(e.target.value);
                list.setPage(1);
              }}
              className="h-9 w-44"
              aria-label="Filter role"
            >
              <option value="">Semua role</option>
              {roleOptions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name || "Tanpa nama"}
                </option>
              ))}
            </Select>
            <Select
              value={workAreaId}
              onChange={(e) => {
                setWorkAreaId(e.target.value);
                list.setPage(1);
              }}
              className="h-9 w-44"
              aria-label="Filter wilayah"
            >
              <option value="">Semua wilayah</option>
              {workAreaOptions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name || "Tanpa nama"}
                </option>
              ))}
            </Select>
            <Select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                list.setPage(1);
              }}
              className="h-9 w-44"
              aria-label="Urutkan pengguna"
            >
              <option value="newest">Terbaru</option>
              <option value="oldest">Terlama</option>
              <option value="name_asc">Nama A-Z</option>
              <option value="name_desc">Nama Z-A</option>
            </Select>
          </Toolbar>
        }
        pagination={{ meta: list.meta, page: list.page, perPage: list.perPage, onPageChange: list.setPage, onPerPageChange: list.setPerPage }}
      >
        <TableWrap>
          <Thead>
            <tr>
              <Th className="w-12">No</Th>
              <Th>Pengguna</Th>
              <Th>Role</Th>
              <Th>Wilayah</Th>
              <Th>Aktif sejak</Th>
              <Th align="right">Aksi</Th>
            </tr>
          </Thead>
          <tbody>
            {list.loading ? (
              <LoadingRows rows={list.perPage > 8 ? 8 : list.perPage} cols={6} />
            ) : list.data.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  <EmptyState icon={Users} title="Belum ada pengguna" description="Data yang Anda tambahkan akan tampil di sini." />
                </td>
              </tr>
            ) : (
              list.data.map((item, i) => {
                if (!item) return null;
                // Buang elemen null pada array role/wilayah (data lama dari backend sebelum diperbaiki)
                const roles = Array.isArray(item.roles) ? item.roles.filter((r) => r && r.name) : [];
                const work_areas = Array.isArray(item.work_areas) ? item.work_areas.filter((r) => r && r.name) : [];
                return (
                  <Tr key={item.id || i}>
                    <Td className="text-faint">{rowNumber(list.meta, i)}</Td>
                    <Td>
                      <NameCell icon={RowIcon} sub={item.email || "-"}>
                        {item.name || "-"}
                      </NameCell>
                    </Td>
                    <Td>
                      <div className="flex flex-wrap gap-1">
                        {roles.length > 0 ? roles.map((r) => <Badge key={r.id || r.name} tone="accent">{r.name}</Badge>) : <span className="text-xs italic text-faint">Tanpa role</span>}
                      </div>
                    </Td>
                    <Td>
                      <div className="flex flex-wrap gap-1">
                        {work_areas.length > 0 ? work_areas.map((r) => <Badge key={r.id || r.name} tone="ok">{r.name}</Badge>) : <span className="text-xs italic text-faint">Tanpa wilayah</span>}
                      </div>
                    </Td>
                    <Td className="whitespace-nowrap">
                      {item.is_verified ? (
                        formatShortDate(item.verified_at || item.created_at)
                      ) : (
                        <span className="text-xs italic text-faint">Belum verifikasi</span>
                      )}
                    </Td>
                    <Td align="right">
                      <RowActions
                        label="pengguna"
                        canView={can("read")}
                        canEdit={can("update")}
                        canDelete={can("delete")}
                        onView={() => setViewing(item.id)}
                        onEdit={() => setDialog({ id: item.id })}
                        onRemove={() => list.askRemove(item.id)}
                      />
                    </Td>
                  </Tr>
                );
              })
            )}
          </tbody>
        </TableWrap>
      </ListLayout>

      {viewing && (
        <DetailDialog
          id={viewing}
          title="Detail Pengguna"
          icon={UserCog}
          moduleCode="users"
          load={async (id) => ({ data: await loadUserBundle(id) })}
          errorPrefix="Gagal mengambil rincian pengguna"
          onClose={() => setViewing(null)}
          build={({ user, availableRoles, availableWorkAreas, userRoles, userWorkAreas }) => {
            const roleNames = userRoles.map((ur) => availableRoles.find((r) => r.id === ur.role_id)).filter(Boolean).map((r) => r.name || r.role_name);
            const workAreaNames = userWorkAreas.map((ur) => availableWorkAreas.find((r) => r.id === ur.work_area_id)).filter(Boolean).map((r) => r.name || r.work_area_name);
            return {
              note: VIEW_NOTE,
              hero: { initial: (user?.name || "?").trim().charAt(0).toUpperCase(), title: user?.name, subtitle: user?.email },
              rows: [
                ["Role", roleNames.length > 0 ? <div className="flex flex-wrap justify-end gap-1.5">{roleNames.map((n) => <Badge key={n} tone="accent">{n}</Badge>)}</div> : "Belum memiliki role"],
                ["Wilayah kerja", workAreaNames.length > 0 ? <div className="flex flex-wrap justify-end gap-1.5">{workAreaNames.map((n) => <Badge key={n} tone="ok">{n}</Badge>)}</div> : "Tanpa wilayah kerja"],
              ],
            };
          }}
        />
      )}

      {dialog && (
        <UserDialog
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
