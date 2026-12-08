import React, { useEffect, useState, useCallback } from "react";
import { Plus, Eye, Pencil, Trash2, CalendarClock, FileCheck2, Gavel } from "lucide-react";
import * as api from "../api";
import ScheduleDialog from "../components/ScheduleDialog";
import CourtViewDialog from "../components/CourtViewDialog";
import CourtEditDialog from "../components/CourtEditDialog";
import CourtResultDialog from "../components/CourtResultDialog";
import CourtScheduleDialog from "../components/CourtScheduleDialog";
import ConfirmModal from "../../../shared/components/ConfirmModal";
import LoadingOverlay from "../../../shared/components/LoadingOverlay";
import WorkAreaBadge from "../../../shared/components/WorkAreaBadge";
import { useToast } from "../../../shared/hooks/useToast";
import { useAuth } from "../../../shared/hooks/useAuth";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { statusLabel } from "../../../shared/utils/statusLabel";
import { formatShortDate } from "../../../shared/utils/dateFormat";
import { Badge, Button, Card, IconButton, Page, PageHeader, Pagination, Segmented, Select, TableWrap, Thead, Th, Tr, Td, EmptyState, LoadingRows, COURT_TONE, rowNumber } from "../../../ui";

const RANGE_OPTIONS = [
  { value: "upcoming", label: "Akan datang" },
  { value: "today", label: "Hari ini" },
  { value: "week", label: "Minggu ini" },
  { value: "past", label: "Riwayat" },
  { value: "all", label: "Semua" },
];

const STATUS_OPTIONS = ["Scheduled", "Rescheduled", "Absent", "Cancelled", "Completed"];

// Rentang tanggal dari quick-filter. Pakai komponen tanggal lokal, bukan toISOString() (UTC bikin tengah malam WIB jadi kemarin)
const toDateStr = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const getDateRange = (range) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  switch (range) {
    case "today":
      return { dateFrom: toDateStr(today), dateTo: toDateStr(today) };
    case "week": {
      // Senin - Minggu di minggu berjalan
      const day = today.getDay(); // 0 = Minggu
      const diffToMonday = day === 0 ? -6 : 1 - day;
      const monday = new Date(today);
      monday.setDate(today.getDate() + diffToMonday);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      return { dateFrom: toDateStr(monday), dateTo: toDateStr(sunday) };
    }
    case "upcoming":
      return { dateFrom: toDateStr(today), dateTo: "" };
    case "past": {
      const yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);
      return { dateFrom: "", dateTo: toDateStr(yesterday) };
    }
    case "all":
    default:
      return { dateFrom: "", dateTo: "" };
  }
};

const ListPage = () => {
  usePageTitle("Persidangan");
  const toast = useToast();
  const { permissions } = useAuth();
  const canCreate = permissions.includes("courts.create");
  const canUpdate = permissions.includes("courts.update");
  const canDelete = permissions.includes("courts.delete");

  const [data, setData] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [loading, setLoading] = useState(true);

  // Filter: bawaan "Akan datang" supaya halaman ini langsung berguna sebagai jadwal
  const [range, setRange] = useState("upcoming");
  const [workAreaId, setWorkAreaId] = useState("");
  const [status, setStatus] = useState("");
  const [workAreasOptions, setWorkAreasOptions] = useState([]);

  const [isOpenModal, setIsOpenModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [selectedCourtId, setSelectedCourtId] = useState(null);
  const [viewingId, setViewingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [resultId, setResultId] = useState(null);
  const [reschedulingId, setReschedulingId] = useState(null);

  useEffect(() => {
    api
      .getWorkAreas()
      .then((res) => setWorkAreasOptions(res?.data || []))
      .catch((err) => console.error("Gagal memuat daftar work_area:", err));
  }, []);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const { dateFrom, dateTo } = getDateRange(range);
      const res = await api.getAll(page, perPage, { workAreaId, status, dateFrom, dateTo });
      setData(res.data || []);
      setMeta(res.meta);
    } catch (err) {
      console.error(err);
      toast.error("Gagal mengambil data persidangan");
    } finally {
      setLoading(false);
    }
  }, [page, perPage, range, workAreaId, status, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const confirmRemove = async () => {
    if (!selectedCourtId) return;
    try {
      setDeleting(true);
      await api.remove(selectedCourtId);
      setSelectedCourtId(null);
      fetchData();
      toast.success("Jadwal sidang berhasil dihapus");
    } catch (err) {
      console.error(err);
      toast.error("Gagal menghapus persidangan: " + (err?.message || ""));
    } finally {
      setDeleting(false);
    }
  };

  const today = toDateStr(new Date());
  // Slot aksi dibuat tetap (detail, jadwal/hasil, ubah, hapus) supaya ikon di setiap baris sejajar walau aksinya berbeda.
  const showRemoveSlot = canDelete && data.some((item) => item.status?.toLowerCase() === "draft");
  const Spacer = () => <span className="h-8 w-8" aria-hidden="true" />;

  return (
    <Page>
      <LoadingOverlay show={deleting} title="Menghapus persidangan..." message="Mohon tunggu sebentar, data sedang dihapus." />
      <ConfirmModal
        isOpen={!!selectedCourtId}
        title="Hapus Persidangan"
        message="Apakah Anda yakin ingin menghapus persidangan ini? Tindakan ini tidak dapat dibatalkan."
        confirmText="Ya, hapus"
        variant="danger"
        isLoading={deleting}
        onConfirm={confirmRemove}
        onClose={() => setSelectedCourtId(null)}
      />

      <PageHeader
        title="Persidangan"
        description={`Pantau persidangan yang akan datang di seluruh wilayah kerja.${canCreate ? " Draf agenda sidang yang tidak diubah lebih dari 30 hari dihapus otomatis." : ""}`}
        actions={
          canCreate && (
            <Button variant="primary" icon={Plus} onClick={() => setIsOpenModal(true)}>
              Tambah persidangan
            </Button>
          )
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center lg:justify-between">
          <Segmented
            size="sm"
            value={range}
            onChange={(v) => {
              setRange(v);
              setPage(1);
            }}
            options={RANGE_OPTIONS}
            className="self-start overflow-x-auto"
          />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Select
              value={workAreaId}
              onChange={(e) => {
                setWorkAreaId(e.target.value);
                setPage(1);
              }}
              className="h-9 w-full sm:w-44"
              aria-label="Filter wilayah"
            >
              <option value="">Semua wilayah</option>
              {workAreasOptions.map((work_area) => (
                <option key={work_area?.id} value={work_area?.id}>
                  {work_area?.name || "Tanpa nama"}
                </option>
              ))}
            </Select>
            <Select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="h-9 w-full sm:w-44"
              aria-label="Filter status"
            >
              <option value="">Semua status</option>
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {statusLabel(opt)}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {viewingId && <CourtViewDialog id={viewingId} onClose={() => setViewingId(null)} onChanged={fetchData} />}
        {editingId && <CourtEditDialog id={editingId} onClose={() => setEditingId(null)} onChanged={fetchData} />}
        {resultId && <CourtResultDialog id={resultId} onClose={() => setResultId(null)} onChanged={fetchData} />}
        {reschedulingId && <CourtScheduleDialog id={reschedulingId} onClose={() => setReschedulingId(null)} onChanged={fetchData} />}

        <TableWrap>
          <Thead>
            <tr>
              <Th className="w-12">No</Th>
              <Th>Nomor pengaduan</Th>
              <Th>Nama pelapor</Th>
              <Th>Wilayah</Th>
              <Th align="center">Sidang</Th>
              <Th>Jadwal</Th>
              <Th align="center">Status</Th>
              <Th align="right">Aksi</Th>
            </tr>
          </Thead>
          <tbody>
            {loading ? (
              <LoadingRows rows={perPage > 8 ? 8 : perPage} cols={8} />
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={8}>
                  <EmptyState icon={Gavel} title="Tidak ada persidangan yang cocok dengan filter ini" />
                </td>
              </tr>
            ) : (
              data.map((item, i) => {
                const currentStatus = item.status?.toLowerCase();
                const canReschedule = canUpdate && ["draft", "rescheduled"].includes(currentStatus);
                const canRecord = canUpdate && currentStatus === "scheduled";
                return (
                  <Tr key={item.id}>
                    <Td className="text-faint">{rowNumber(meta, i)}</Td>
                    <Td className="whitespace-nowrap font-medium">{item.case_number || "-"}</Td>
                    <Td className="font-medium">{item.reporter_name || "-"}</Td>
                    <Td className="whitespace-nowrap">
                      <WorkAreaBadge name={item.work_area_name} />
                    </Td>
                    <Td align="center" className="whitespace-nowrap text-muted">
                      {item.session_number ? `Ke-${item.session_number}` : "-"}
                    </Td>
                    <Td className="whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="flex items-center gap-1.5 font-medium">
                          {formatShortDate(item.date)}
                          {item.date === today && <Badge tone="accent">Hari ini</Badge>}
                        </span>
                        <span className="border-l border-line pl-2 text-xs text-muted">{item.time ? String(item.time).slice(0, 5) : "-"}</span>
                      </div>
                    </Td>
                    <Td align="center">
                      <Badge tone={COURT_TONE[currentStatus] || "neutral"} dot>
                        {statusLabel(item.status)}
                      </Badge>
                    </Td>
                    <Td align="right">
                      <div className="flex items-center justify-end gap-0.5">
                        <IconButton icon={Eye} tone="accent" label="Detail sidang" onClick={() => setViewingId(item.id)} />
                        {canReschedule ? (
                          <IconButton icon={CalendarClock} tone="accent" label="Atur ulang jadwal" onClick={() => setReschedulingId(item.id)} />
                        ) : canRecord ? (
                          <IconButton icon={FileCheck2} tone="accent" label="Isi hasil sidang" onClick={() => setResultId(item.id)} />
                        ) : (
                          <Spacer />
                        )}
                        {canUpdate ? <IconButton icon={Pencil} tone="warn" label="Ubah data sidang" onClick={() => setEditingId(item.id)} /> : <Spacer />}
                        {/* Sidang hanya boleh dihapus selagi masih Draf (aturan di backend, service.remove). */}
                        {showRemoveSlot && (canDelete && currentStatus === "draft" ? <IconButton icon={Trash2} tone="danger" label="Hapus persidangan" onClick={() => setSelectedCourtId(item.id)} /> : <Spacer />)}
                      </div>
                    </Td>
                  </Tr>
                );
              })
            )}
          </tbody>
        </TableWrap>

        <Pagination
          meta={meta}
          page={page}
          perPage={perPage}
          onPageChange={setPage}
          onPerPageChange={(n) => {
            setPage(1);
            setPerPage(n);
          }}
        />
      </Card>

      {isOpenModal && (
        <ScheduleDialog
          onClose={() => setIsOpenModal(false)}
          onSaved={() => {
            setIsOpenModal(false);
            fetchData();
          }}
        />
      )}
    </Page>
  );
};

export default ListPage;
