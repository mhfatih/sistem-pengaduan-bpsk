import React, { useState } from "react";
import { Download, FileText, Plus } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import * as api from "../api";
import ConfirmModal from "../../../shared/components/ConfirmModal";
import ReportDialog from "../components/ReportDialog";
import WorkAreaBadge from "../../../shared/components/WorkAreaBadge";
import { useCrudList } from "../../../shared/hooks/useCrudList";
import { useCreateCase } from "../../../shared/hooks/useCreateCase";
import { useModuleIcon } from "../../../shared/hooks/useModuleIcon";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { useAuth } from "../../../shared/hooks/useAuth";
import { statusLabel } from "../../../shared/utils/statusLabel";
import { Badge, Button, Card, Page, PageHeader, Pagination, Segmented, Select, TableWrap, Thead, Th, Tr, Td, EmptyState, LoadingRows, CASE_TONE, rowNumber } from "../../../ui";
import { Toolbar, RowActions, NameCell } from "../../../ui/crud";

// Petugas membuat pengaduan juga (sebagai pengguna), jadi daftar bisa dipisah antara pengaduan masyarakat dan milik sendiri.
const SCOPE_OPTIONS = [
  { value: "", label: "Semua" },
  { value: "public", label: "Dari masyarakat" },
  { value: "mine", label: "Pengaduan saya" },
];

const STATUS_OPTIONS = [
  ["Draft", "Draf"],
  ["Submitted", "Diajukan"],
  ["Approved", "Disetujui"],
  ["In Progress", "Diproses"],
  ["Completed", "Selesai"],
  ["Withdrawn", "Dicabut"],
  ["Rejected", "Ditolak"],
];
const CASE_STATUS_VALUES = STATUS_OPTIONS.map(([v]) => v);

const ListPage = () => {
  usePageTitle("Pengaduan");
  const navigate = useNavigate();
  const { user, permissions } = useAuth();
  const isStaff = (user?.work_areas?.length || 0) > 0;
  const RowIcon = useModuleIcon("cases", FileText);
  const { askCreate, createModal } = useCreateCase();

  // Status awal bisa dibawa dari tautan (mis. kartu dashboard: /cases?status=Approved).
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState(() => {
    const fromUrl = searchParams.get("status") || "";
    return CASE_STATUS_VALUES.includes(fromUrl) ? fromUrl : "";
  });
  const [scope, setScope] = useState("");
  const [reportOpen, setReportOpen] = useState(false);

  const list = useCrudList({
    fetcher: ({ search, page, perPage, status: st, scope: sc }) => api.getAll(search, st, page, perPage, isStaff ? sc : ""),
    remover: api.remove,
    label: "pengaduan",
    extra: { status, scope },
  });

  // Tanpa permission "cases.delete", tombol hapus hanya muncul untuk pengaduan yang masih Draft (sama dengan aturan backend).
  const canDeleteAnyStatus = permissions.includes("cases.delete");

  return (
    <>
      <Page>
        <PageHeader
          title="Pengaduan"
          description="Kelola seluruh data pengaduan yang masuk. Draf yang tidak diubah lebih dari 30 hari dihapus otomatis."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {permissions.includes("cases.update") && (
                <Button icon={Download} onClick={() => setReportOpen(true)}>
                  Unduh laporan
                </Button>
              )}
              <Button variant="primary" icon={Plus} onClick={askCreate}>
                Tambah pengaduan
              </Button>
            </div>
          }
        />

        <Card className="overflow-hidden">
          {isStaff && (
            <div className="border-b border-line px-4 pt-3">
              <Segmented
                size="sm"
                value={scope}
                onChange={(v) => {
                  setScope(v);
                  list.setPage(1);
                }}
                options={SCOPE_OPTIONS}
                className="mb-3"
              />
            </div>
          )}

          <Toolbar search={list.search} onSearch={list.onSearch}>
            <Select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                list.setPage(1);
              }}
              className="h-9 w-48"
              aria-label="Filter status"
            >
              <option value="">Semua status</option>
              {STATUS_OPTIONS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Toolbar>

          <TableWrap>
            <Thead>
              <tr>
                <Th className="w-12">No</Th>
                <Th>Nomor pengaduan</Th>
                <Th>Nama pelapor</Th>
                <Th>Wilayah</Th>
                <Th>Jenis pengaduan</Th>
                <Th align="center">Status</Th>
                <Th align="right">Aksi</Th>
              </tr>
            </Thead>
            <tbody>
              {list.loading ? (
                <LoadingRows rows={list.perPage > 8 ? 8 : list.perPage} cols={7} />
              ) : list.data.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <EmptyState icon={FileText} title="Belum ada data pengaduan" description="Pengaduan yang masuk akan tampil di sini." />
                  </td>
                </tr>
              ) : (
                list.data.map((item, i) => (
                  <Tr key={item.id} onClick={() => navigate(`/cases/${item.id}/view`)}>
                    <Td className="text-faint">{rowNumber(list.meta, i)}</Td>
                    <Td>
                      <NameCell icon={RowIcon}>{item.case_number || <span className="text-xs italic text-faint">Belum terdaftar</span>}</NameCell>
                    </Td>
                    <Td className="font-medium">{item.reporter_name || "-"}</Td>
                    <Td className="text-muted">
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        <span>{item.city_name || "-"}</span>
                        <WorkAreaBadge name={item.work_area_name} />
                      </div>
                    </Td>
                    <Td>{item.complaint_type ? <Badge tone="neutral">{item.complaint_type}</Badge> : "-"}</Td>
                    <Td align="center">
                      <Badge tone={CASE_TONE[item.status]} dot>
                        {statusLabel(item.status)}
                      </Badge>
                    </Td>
                    <Td align="right" onClick={(e) => e.stopPropagation()}>
                      <RowActions
                        label="pengaduan"
                        canView
                        canDelete={canDeleteAnyStatus || item.status === "Draft"}
                        onView={() => navigate(`/cases/${item.id}/view`)}
                        onRemove={() => list.askRemove(item.id)}
                      />
                    </Td>
                  </Tr>
                ))
              )}
            </tbody>
          </TableWrap>

          <Pagination meta={list.meta} page={list.page} perPage={list.perPage} onPageChange={list.setPage} onPerPageChange={list.setPerPage} />
        </Card>
      </Page>

      {createModal}
      {reportOpen && <ReportDialog onClose={() => setReportOpen(false)} />}
      <ConfirmModal {...list.confirmProps} />
    </>
  );
};

export default ListPage;
