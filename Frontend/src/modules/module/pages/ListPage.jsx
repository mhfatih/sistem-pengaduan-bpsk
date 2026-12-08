import React, { useState } from "react";
import { LayoutGrid, HelpCircle } from "lucide-react";
import * as api from "../api";
import ModuleForm from "../components/ModuleForm";
import ConfirmModal from "../../../shared/components/ConfirmModal";
import { ICONS } from "../../../shared/constants/icons";
import { useAuth } from "../../../shared/hooks/useAuth";
import { useCrudList } from "../../../shared/hooks/useCrudList";
import { useModuleIcon } from "../../../shared/hooks/useModuleIcon";
import { useToast } from "../../../shared/hooks/useToast";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { TableWrap, Thead, Th, Tr, Td, EmptyState, LoadingRows, rowNumber } from "../../../ui";
import { ListLayout, Toolbar, RowActions, NameCell, FormDialog, DetailDialog } from "../../../ui/crud";

const NOTE = "Modul adalah bagian sistem yang tampil sebagai menu dan menjadi dasar pengaturan hak akses. Kode modul dipakai sistem, jadi jangan diubah sembarangan.";

const ListPage = () => {
  usePageTitle("Daftar Modul");
  const { permissions } = useAuth();
  const toast = useToast();
  const RowIcon = useModuleIcon("modules", LayoutGrid);
  const [viewing, setViewing] = useState(null);
  const [dialog, setDialog] = useState(null);

  const list = useCrudList({
    fetcher: ({ search, page, perPage }) => api.getAll(search, page, perPage),
    remover: api.remove,
    label: "modul",
  });

  const can = (action) => permissions.includes(`modules.${action}`);

  return (
    <>
      <ListLayout
        title="Daftar Modul"
        description="Kelola modul sistem yang tampil sebagai menu dan dasar hak akses."
        createLabel="Tambah Modul"
        canCreate={can("create")}
        onCreate={() => setDialog({ id: null })}
        toolbar={<Toolbar search={list.search} onSearch={list.onSearch} />}
        pagination={{ meta: list.meta, page: list.page, perPage: list.perPage, onPageChange: list.setPage, onPerPageChange: list.setPerPage }}
      >
        <TableWrap>
          <Thead>
            <tr>
              <Th className="w-14">No</Th>
              <Th>Nama modul</Th>
              <Th>Label</Th>
              <Th>Kode</Th>
              <Th>URL</Th>
              <Th align="center">Ikon</Th>
              <Th align="right">Aksi</Th>
            </tr>
          </Thead>
          <tbody>
            {list.loading ? (
              <LoadingRows rows={list.perPage > 8 ? 8 : list.perPage} cols={7} />
            ) : list.data.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  <EmptyState icon={LayoutGrid} title="Belum ada modul" description="Data yang Anda tambahkan akan tampil di sini." />
                </td>
              </tr>
            ) : (
              list.data.map((item, i) => {
                const ItemIcon = (item.icon && ICONS[item.icon]) || HelpCircle;
                return (
                  <Tr key={item.id}>
                    <Td className="text-faint">{rowNumber(list.meta, i)}</Td>
                    <Td>
                      <NameCell icon={RowIcon}>{item.name}</NameCell>
                    </Td>
                    <Td className="text-muted">{item.label || "-"}</Td>
                    <Td className="font-mono text-xs text-muted">{item.code || "-"}</Td>
                    <Td className="font-mono text-xs text-muted">{item.url || "-"}</Td>
                    <Td align="center">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-line bg-subtle text-ink" title={item.icon || "Belum diatur"}>
                        <ItemIcon size={16} />
                      </span>
                    </Td>
                    <Td align="right">
                      <RowActions
                        label="modul"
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
          title="Detail Modul"
          icon={LayoutGrid}
          moduleCode="modules"
          load={api.getById}
          errorPrefix="Gagal mengambil rincian modul"
          onClose={() => setViewing(null)}
          build={(d) => {
            const IconComp = d.icon ? ICONS[d.icon] : null;
            return {
              note: "Modul sistem yang tampil sebagai menu di sidebar dan menjadi dasar pengaturan hak akses.",
              hero: { icon: IconComp || LayoutGrid, title: d.name, subtitle: "Modul sistem" },
              rows: [
                ["Label", d.label],
                ["Kode", d.code],
                ["URL", d.url],
                [
                  "Ikon menu sidebar",
                  d.icon ? (
                    <span className="inline-flex items-center gap-2">
                      {IconComp && (
                        <span className="flex h-7 w-7 items-center justify-center rounded-control bg-accent-soft text-accent-ink">
                          <IconComp size={15} />
                        </span>
                      )}
                      {d.icon}
                    </span>
                  ) : (
                    "Belum diatur"
                  ),
                ],
              ],
            };
          }}
        />
      )}

      {dialog && (
        <FormDialog
          id={dialog.id}
          title={dialog.id ? "Ubah Modul" : "Tambah Modul"}
          icon={LayoutGrid}
          moduleCode="modules"
          load={api.getById}
          errorPrefix="Gagal mengambil data modul"
          onClose={() => setDialog(null)}
        >
          {(data, isCreate) => (
            <ModuleForm
              isCreate={isCreate}
              moduleId={dialog.id}
              moduleData={data}
              note={NOTE}
              onSuccess={() => {
                setDialog(null);
                list.refetch();
                toast.success("Modul berhasil disimpan");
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
