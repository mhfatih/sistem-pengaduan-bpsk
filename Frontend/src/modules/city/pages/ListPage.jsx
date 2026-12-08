import React, { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import * as api from "../api";
import { getOptions as getWorkAreaOptions } from "../../workArea/api";
import CityForm from "../components/CityForm";
import ConfirmModal from "../../../shared/components/ConfirmModal";
import { useAuth } from "../../../shared/hooks/useAuth";
import { useCrudList } from "../../../shared/hooks/useCrudList";
import { useModuleIcon } from "../../../shared/hooks/useModuleIcon";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { Select, Badge, TableWrap, Thead, Th, Tr, Td, EmptyState, LoadingRows, rowNumber } from "../../../ui";
import { ListLayout, Toolbar, RowActions, NameCell, FormDialog, DetailDialog } from "../../../ui/crud";

const NOTE = "Setiap kabupaten/kota berada di satu wilayah kerja (WKP). Wilayah kerja inilah yang menentukan petugas mana yang menangani pengaduan dari daerah tersebut.";

const ListPage = () => {
  usePageTitle("Daftar Kabupaten/Kota");
  const { permissions } = useAuth();
  const RowIcon = useModuleIcon("cities", MapPin);
  const [viewing, setViewing] = useState(null);
  const [dialog, setDialog] = useState(null); // { id }: id kosong berarti tambah data baru
  const [workAreaId, setWorkAreaId] = useState("");
  const [work_areas, setWorkAreas] = useState([]);

  const list = useCrudList({
    fetcher: ({ search, page, perPage, workAreaId: rid }) => api.getAll(search, page, perPage, rid),
    remover: api.remove,
    label: "kabupaten/kota",
    extra: { workAreaId },
  });

  useEffect(() => {
    getWorkAreaOptions().then((res) => setWorkAreas(res?.data || [])).catch(() => {});
  }, []);

  const can = (action) => permissions.includes(`cities.${action}`);

  return (
    <>
      <ListLayout
        title="Daftar Kabupaten/Kota"
        description="Kelola data kabupaten/kota dan wilayah kerjanya."
        createLabel="Tambah Kabupaten/Kota"
        canCreate={can("create")}
        onCreate={() => setDialog({ id: null })}
        toolbar={
          <Toolbar search={list.search} onSearch={list.onSearch}>
            <Select
              value={workAreaId}
              onChange={(e) => {
                setWorkAreaId(e.target.value);
                list.setPage(1);
              }}
              className="h-9 w-52"
              aria-label="Filter wilayah kerja"
            >
              <option value="">Semua wilayah kerja</option>
              {work_areas.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </Select>
          </Toolbar>
        }
        pagination={{ meta: list.meta, page: list.page, perPage: list.perPage, onPageChange: list.setPage, onPerPageChange: list.setPerPage }}
      >
        <TableWrap>
          <Thead>
            <tr>
              <Th className="w-14">No</Th>
              <Th>Kabupaten/Kota</Th>
              <Th>Wilayah kerja</Th>
              <Th>Deskripsi</Th>
              <Th align="right">Aksi</Th>
            </tr>
          </Thead>
          <tbody>
            {list.loading ? (
              <LoadingRows rows={list.perPage > 8 ? 8 : list.perPage} cols={5} />
            ) : list.data.length === 0 ? (
              <tr>
                <td colSpan={5}>
                  <EmptyState icon={MapPin} title="Belum ada kabupaten/kota" description="Data yang Anda tambahkan akan tampil di sini." />
                </td>
              </tr>
            ) : (
              list.data.map((item, i) => (
                <Tr key={item.id}>
                  <Td className="text-faint">{rowNumber(list.meta, i)}</Td>
                  <Td>
                    <NameCell icon={RowIcon}>{item.name}</NameCell>
                  </Td>
                  <Td>
                    <Badge tone="accent">{item.work_area_name || "Tidak ada wilayah kerja"}</Badge>
                  </Td>
                  <Td className="max-w-xs truncate text-muted">{item.description || "-"}</Td>
                  <Td align="right">
                    <RowActions
                      label="kabupaten/kota"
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
          title="Detail Kabupaten/Kota"
          icon={MapPin}
          moduleCode="cities"
          load={api.getById}
          errorPrefix="Gagal mengambil rincian kabupaten/kota"
          onClose={() => setViewing(null)}
          build={(d) => ({
            note: NOTE,
            hero: { title: d.name, subtitle: "Kabupaten/Kota" },
            rows: [
              ["Wilayah kerja", d.work_area_name || "Tidak ada wilayah kerja"],
              ["Deskripsi", d.description],
            ],
          })}
        />
      )}

      {dialog && (
        <FormDialog
          id={dialog.id}
          title={dialog.id ? "Ubah Kabupaten/Kota" : "Tambah Kabupaten/Kota"}
          icon={MapPin}
          moduleCode="cities"
          load={api.getById}
          errorPrefix="Gagal mengambil data kabupaten/kota"
          onClose={() => setDialog(null)}
        >
          {(data, isCreate) => (
            <CityForm
              isCreate={isCreate}
              cityId={dialog.id}
              cityData={data}
              note={NOTE}
              onSuccess={() => {
                setDialog(null);
                list.refetch();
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
