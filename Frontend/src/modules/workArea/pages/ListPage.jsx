import React, { useState } from "react";
import { Map } from "lucide-react";
import * as api from "../api";
import WorkAreaForm from "../components/WorkAreaForm";
import ConfirmModal from "../../../shared/components/ConfirmModal";
import { useAuth } from "../../../shared/hooks/useAuth";
import { useCrudList } from "../../../shared/hooks/useCrudList";
import { useModuleIcon } from "../../../shared/hooks/useModuleIcon";
import { useToast } from "../../../shared/hooks/useToast";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { TableWrap, Thead, Th, Tr, Td, EmptyState, LoadingRows, rowNumber } from "../../../ui";
import { ListLayout, Toolbar, RowActions, NameCell, FormDialog, DetailDialog } from "../../../ui/crud";

const NOTE = "Kantor wilayah kerja BPSK. Kabupaten/kota berada di bawah satu wilayah kerja, dan petugas wilayah menangani pengaduan dari daerahnya.";

const ListPage = () => {
  usePageTitle("Daftar Wilayah Kerja");
  const { user, permissions } = useAuth();
  const toast = useToast();
  const RowIcon = useModuleIcon("work_areas", Map);
  const userWorkAreaIds = (user?.work_areas || []).map((r) => r.work_area_id);
  const [viewing, setViewing] = useState(null);
  const [dialog, setDialog] = useState(null);

  const list = useCrudList({
    fetcher: ({ search, page, perPage }) => api.getAll(search, page, perPage),
    remover: api.remove,
    label: "wilayah kerja",
  });

  const can = (action) => permissions.includes(`work_areas.${action}`);
  // Pemegang izin tambah dan hapus (Superadmin) boleh ubah/hapus semua wilayah; yang lain cuma wilayahnya sendiri
  const manageAll = can("create") && can("delete");
  const ownsWorkArea = (workAreaId) => manageAll || userWorkAreaIds.length === 0 || userWorkAreaIds.includes(workAreaId);

  return (
    <>
      <ListLayout
        title="Daftar Wilayah Kerja"
        description="Kelola data wilayah kerja dan deskripsinya."
        createLabel="Tambah Wilayah Kerja"
        canCreate={can("create")}
        onCreate={() => setDialog({ id: null })}
        toolbar={<Toolbar search={list.search} onSearch={list.onSearch} />}
        pagination={{ meta: list.meta, page: list.page, perPage: list.perPage, onPageChange: list.setPage, onPerPageChange: list.setPerPage }}
      >
        <TableWrap>
          <Thead>
            <tr>
              <Th className="w-14">No</Th>
              <Th>Wilayah kerja</Th>
              <Th>Kantor di kota</Th>
              <Th>Email</Th>
              <Th>Deskripsi</Th>
              <Th align="right">Aksi</Th>
            </tr>
          </Thead>
          <tbody>
            {list.loading ? (
              <LoadingRows rows={list.perPage > 8 ? 8 : list.perPage} cols={6} />
            ) : list.data.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  <EmptyState icon={Map} title="Belum ada wilayah kerja" description="Data yang Anda tambahkan akan tampil di sini." />
                </td>
              </tr>
            ) : (
              list.data.map((item, i) => (
                <Tr key={item.id}>
                  <Td className="text-faint">{rowNumber(list.meta, i)}</Td>
                  <Td>
                    <NameCell icon={RowIcon}>{item.name}</NameCell>
                  </Td>
                  <Td className="whitespace-nowrap">{item.city_name || "-"}</Td>
                  <Td className="text-muted">
                    {item.email ? (
                      <a href={`mailto:${item.email}`} className="hover:text-accent-ink hover:underline">
                        {item.email}
                      </a>
                    ) : (
                      "-"
                    )}
                  </Td>
                  <Td className="max-w-[16rem] truncate text-muted" title={item.description || ""}>
                    {item.description || "-"}
                  </Td>
                  <Td align="right">
                    <RowActions
                      label="wilayah kerja"
                      canView={can("read")}
                      canEdit={can("update") && ownsWorkArea(item.id)}
                      canDelete={can("delete") && ownsWorkArea(item.id)}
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
          title="Detail Wilayah Kerja"
          icon={Map}
          moduleCode="work_areas"
          load={api.getById}
          errorPrefix="Gagal mengambil rincian wilayah kerja"
          onClose={() => setViewing(null)}
          build={(d) => {
            const location = d.location?.trim();
            const locationValue = /^https?:\/\//i.test(location || "") ? (
              <a href={location} target="_blank" rel="noopener noreferrer" className="text-accent-ink hover:underline">
                Buka di peta
              </a>
            ) : (
              location
            );
            return {
              note: "Kantor wilayah kerja BPSK yang menangani pengaduan dari kabupaten/kota di bawah naungannya.",
              hero: { title: d.name, subtitle: "Kantor wilayah kerja BPSK" },
              rows: [
                ["Deskripsi", d.description],
                ["Alamat kantor", d.address],
                ["No. Telepon/HP", d.phone],
                ["Email", d.email],
                ["Kode pos", d.postal_code],
                ["Kabupaten/kota kantor", d.city_name],
                ["Lokasi", locationValue],
              ],
            };
          }}
        />
      )}

      {dialog && (
        <FormDialog
          id={dialog.id}
          title={dialog.id ? "Ubah Wilayah Kerja" : "Tambah Wilayah Kerja"}
          icon={Map}
          moduleCode="work_areas"
          load={api.getById}
          errorPrefix="Gagal mengambil data wilayah kerja"
          size="lg"
          onClose={() => setDialog(null)}
        >
          {(data, isCreate) => (
            <WorkAreaForm
              isCreate={isCreate}
              workAreaId={dialog.id}
              workAreaData={data}
              note={NOTE}
              onSuccess={() => {
                setDialog(null);
                list.refetch();
                toast.success("Wilayah kerja berhasil disimpan");
              }}
              onCancel={() => setDialog(null)}
            />
          )}
        </FormDialog>
      )}

      <ConfirmModal {...list.confirmProps} />
    </>
  );
};

export default ListPage;
