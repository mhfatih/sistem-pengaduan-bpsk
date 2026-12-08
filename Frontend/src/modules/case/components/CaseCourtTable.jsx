import React, { useState } from "react";
import { Eye, Pencil, Trash2, Gavel, Plus, CalendarClock, FileCheck2, FileText } from "lucide-react";
import * as api from "../api";
import { getMinutesUrl } from "../../court/api";
import CourtViewDialog from "../../court/components/CourtViewDialog";
import CourtEditDialog from "../../court/components/CourtEditDialog";
import CourtResultDialog from "../../court/components/CourtResultDialog";
import CourtScheduleDialog from "../../court/components/CourtScheduleDialog";
import ConfirmModal from "../../../shared/components/ConfirmModal";
import LoadingOverlay from "../../../shared/components/LoadingOverlay";
import { useToast } from "../../../shared/hooks/useToast";
import { statusLabel } from "../../../shared/utils/statusLabel";
import { formatShortDate, formatTimeWib } from "../../../shared/utils/dateFormat";
import { FIRST_HEARING_WORKING_DAYS, SETTLEMENT_WORKING_DAYS, addWorkingDays, toDayString, workingDaysUntil } from "../../../shared/utils/workingDays";
import { Alert, Badge, Button, Card, CardHeader, IconButton, TableWrap, Thead, Th, Tr, Td, EmptyState, LoadingRows, COURT_TONE } from "../../../ui";

const CaseCourtTable = ({ loading, data, status, onRefresh, onAddCourt, userPermissions = [], receivedAt = null }) => {
  const toast = useToast();

  // Sama seperti CourtTable: ubah/jadwal/hasil butuh courts.update, hapus butuh courts.delete
  const canCreate = userPermissions.includes("courts.create");
  const canUpdate = userPermissions.includes("courts.update");
  const canDelete = userPermissions.includes("courts.delete");

  // Agenda Draft belum resmi: pihak tanpa courts.update nggak boleh lihat barisnya sama sekali
  const visibleData = canUpdate ? data : data.filter((item) => item.status !== "Draft");

  const [deleting, setDeleting] = useState(false);
  const [selectedCourtId, setSelectedCourtId] = useState(null);
  const [viewingCourtId, setViewingCourtId] = useState(null);
  const [editingCourtId, setEditingCourtId] = useState(null);
  const [resultCourtId, setResultCourtId] = useState(null);
  const [reschedulingCourtId, setReschedulingCourtId] = useState(null);

  const confirmRemoveCourt = async () => {
    if (!selectedCourtId) return;
    try {
      setDeleting(true);
      await api.deleteCourt(selectedCourtId);
      setSelectedCourtId(null);
      onRefresh?.();
      toast.success("Jadwal sidang berhasil dihapus");
    } catch (err) {
      toast.error("Gagal menghapus persidangan: " + err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Card className="overflow-hidden">
      <LoadingOverlay show={deleting} title="Menghapus persidangan..." message="Mohon tunggu sebentar, data sedang dihapus." />

      <ConfirmModal
        isOpen={!!selectedCourtId}
        title="Hapus Persidangan"
        message="Apakah Anda yakin ingin menghapus persidangan ini? Tindakan ini tidak dapat dibatalkan."
        confirmText="Ya, hapus"
        variant="danger"
        isLoading={deleting}
        onConfirm={confirmRemoveCourt}
        onClose={() => setSelectedCourtId(null)}
      />

      {viewingCourtId && <CourtViewDialog id={viewingCourtId} onClose={() => setViewingCourtId(null)} onChanged={onRefresh} />}
      {editingCourtId && <CourtEditDialog id={editingCourtId} onClose={() => setEditingCourtId(null)} onChanged={onRefresh} />}
      {resultCourtId && <CourtResultDialog id={resultCourtId} onClose={() => setResultCourtId(null)} onChanged={onRefresh} />}
      {reschedulingCourtId && <CourtScheduleDialog id={reschedulingCourtId} onClose={() => setReschedulingCourtId(null)} onChanged={onRefresh} />}

      <CardHeader
        icon={Gavel}
        title="Daftar persidangan"
        actions={
          status === "In Progress" &&
          canCreate && (
            <Button size="sm" variant="primary" icon={Plus} onClick={onAddCourt} disabled={loading}>
              Tambah persidangan
            </Button>
          )
        }
      />

      {["Approved", "In Progress"].includes(status) && receivedAt && (() => {
        const base = String(receivedAt).slice(0, 10);
        const deadline = addWorkingDays(base, SETTLEMENT_WORKING_DAYS);
        const left = workingDaysUntil(deadline);
        const text = left >= 0 ? `sisa ${left} hari kerja` : `terlewat ${Math.abs(left)} hari kerja`;
        const hasHearing = data.some((item) => item.status !== "Draft");
        const firstDeadline = addWorkingDays(base, FIRST_HEARING_WORKING_DAYS);
        return (
          <div className="space-y-2 px-5 pb-3">
            {!hasHearing && (
              <Alert tone={workingDaysUntil(firstDeadline) >= 0 ? "info" : "warn"}>
                Sidang pertama paling lambat hari kerja ke-{FIRST_HEARING_WORKING_DAYS} sejak pengaduan diajukan (Pasal 26 ayat 3 Kepmenperindag 350/MPP/Kep/12/2001): {formatShortDate(toDayString(firstDeadline))}.
              </Alert>
            )}
            <Alert tone={left >= 0 ? "info" : "warn"}>
              Batas penyelesaian sengketa {SETTLEMENT_WORKING_DAYS} hari kerja sejak pengaduan diajukan (Pasal 38 Kepmenperindag 350/MPP/Kep/12/2001): {formatShortDate(toDayString(deadline))}, {text}. Hari libur nasional tidak diperhitungkan.
            </Alert>
          </div>
        );
      })()}

      <TableWrap>
        <Thead>
          <tr>
            <Th className="w-12">No</Th>
            <Th>Sidang</Th>
            <Th>Tanggal dan waktu</Th>
            <Th>Status</Th>
            <Th>Metode</Th>
            <Th>Hasil / keterangan</Th>
            <Th align="right">Aksi</Th>
          </tr>
        </Thead>
        <tbody>
          {loading ? (
            <LoadingRows rows={3} cols={7} />
          ) : visibleData.length === 0 ? (
            <tr>
              <td colSpan={7}>
                <EmptyState icon={Gavel} title="Belum ada persidangan untuk pengaduan ini" />
              </td>
            </tr>
          ) : (
            visibleData.map((item, index) => {
              const courtStatus = item.status?.toLowerCase();
              return (
                <Tr key={item.id}>
                  <Td className="text-faint">{index + 1}</Td>
                  <Td className="whitespace-nowrap font-medium">{item.session_number ? `Ke-${item.session_number}` : "-"}</Td>
                  <Td className="whitespace-nowrap">
                    <p className="font-medium">{formatShortDate(item.date)}</p>
                    <p className="text-xs text-muted">{formatTimeWib(item.time)}</p>
                  </Td>
                  <Td>
                    <Badge tone={COURT_TONE[courtStatus] || "neutral"} dot>
                      {statusLabel(item.status)}
                    </Badge>
                  </Td>
                  <Td className="whitespace-nowrap">{item.status === "Completed" ? item.settlement_method || "-" : "-"}</Td>
                  <Td className="min-w-[12rem] whitespace-pre-line leading-relaxed">
                    {item.status === "Completed" ? (
                      item.court_result || "Tidak ada catatan hasil sidang."
                    ) : item.status === "Rescheduled" || item.status === "Absent" || item.status === "Cancelled" ? (
                      item.reason || "-"
                    ) : (
                      <span className="text-faint">-</span>
                    )}
                  </Td>
                  <Td align="right">
                    <div className="flex items-center justify-end gap-0.5">
                      <IconButton icon={Eye} tone="accent" label="Detail sidang" onClick={() => setViewingCourtId(item.id)} />
                      {item.minutes_file && (
                        <a
                          href={getMinutesUrl(item.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Lihat berita acara"
                          aria-label="Lihat berita acara"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-control text-muted transition hover:bg-subtle hover:text-ink"
                        >
                          <FileText size={16} />
                        </a>
                      )}
                      {canUpdate && ["draft", "rescheduled"].includes(courtStatus) && <IconButton icon={CalendarClock} tone="accent" label="Atur ulang jadwal" onClick={() => setReschedulingCourtId(item.id)} />}
                      {canUpdate && courtStatus === "scheduled" && <IconButton icon={FileCheck2} tone="accent" label="Isi hasil sidang" onClick={() => setResultCourtId(item.id)} />}
                      {canUpdate && <IconButton icon={Pencil} tone="warn" label="Ubah data sidang" onClick={() => setEditingCourtId(item.id)} />}
                      {/* Sidang hanya boleh dihapus selagi masih Draft (sama dengan aturan status di backend) */}
                      {canDelete && courtStatus === "draft" && <IconButton icon={Trash2} tone="danger" label="Hapus persidangan" onClick={() => setSelectedCourtId(item.id)} />}
                    </div>
                  </Td>
                </Tr>
              );
            })
          )}
        </tbody>
      </TableWrap>
    </Card>
  );
};

export default CaseCourtTable;
