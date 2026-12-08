import React from "react";
import { getById, getSummonsUrl } from "../api";
import { useAuth } from "../../../shared/hooks/useAuth";
import { FileText, Scale } from "lucide-react";
import FormModal from "../../../shared/components/FormModal";
import DetailRows from "../../../shared/components/DetailRows";
import MinutesSection from "./MinutesSection";
import { useFetch } from "../../../shared/hooks/useFetch";
import { statusLabel } from "../../../shared/utils/statusLabel";
import { formatShortDate, formatTimeWib } from "../../../shared/utils/dateFormat";
import { memberLabel } from "../utils/panel";
import { Badge, Button, PageError, PageLoading, COURT_TONE } from "../../../ui";

const hadirLabel = (flag) => (flag == null ? "Belum dicatat" : Number(flag) ? "Hadir" : "Tidak hadir");

// Popup rincian (hanya baca) persidangan: memuat jadwal, majelis, kehadiran, hasil sidang, dan berita acara.
const CourtViewDialog = ({ id, onClose, onChanged }) => {
  const { permissions } = useAuth();
  const canUpdate = permissions.includes("courts.update");
  const { data, loading, error, refetch } = useFetch(() => getById(id).then((res) => res.data), [id], {
    skip: !id,
    errorPrefix: "Gagal mengambil rincian persidangan",
  });

  const members = String(data?.panel_members || "").split("\n").map((n) => n.trim()).filter(Boolean);
  const status = data?.status;
  const hasAttendance = data?.reporter_present != null || data?.reported_present != null;

  const rows = [
    ["Nama pelapor", data?.reporter_name],
    ["Wilayah", [data?.city_name, data?.work_area_name].filter(Boolean).join(" - ")],
    ["Tanggal", formatShortDate(data?.date)],
    ["Waktu", formatTimeWib(data?.time)],
    ["Lokasi sidang", data?.work_area_address ? `${data.work_area_name ? `${data.work_area_name} - ` : ""}${data.work_area_address}` : null],
  ];
  if (members.length > 0 || data?.clerk_name) {
    members.forEach((name, i) => rows.push([memberLabel(i), name]));
    rows.push(["Panitera", data?.clerk_name]);
  } else {
    rows.push(["Majelis dan panitera", "Belum dicatat"]);
  }
  if (hasAttendance) {
    rows.push(["Kehadiran pelapor", hadirLabel(data.reporter_present)]);
    rows.push(["Kehadiran terlapor", hadirLabel(data.reported_present)]);
  }
  if (status === "Completed") {
    rows.push(["Metode penyelesaian", data?.settlement_method]);
    rows.push(["Hasil sidang", <span key="r" className="whitespace-pre-line font-medium">{data?.court_result}</span>]);
  } else if (status === "Rescheduled" || status === "Absent" || status === "Cancelled") {
    rows.push(["Alasan", <span key="a" className="whitespace-pre-line font-medium">{data?.reason || "Tidak ada alasan tertulis"}</span>]);
  }

  const refresh = async () => {
    await refetch();
    if (onChanged) await onChanged();
  };

  return (
    <FormModal title="Detail Persidangan" icon={Scale} moduleCode="courts" onClose={onClose} size="lg">
      {loading ? (
        <PageLoading text="Memuat data..." />
      ) : error ? (
        <PageError message={error} />
      ) : (
        <DetailRows
          onClose={onClose}
          hero={{
            moduleCode: "courts",
            icon: Scale,
            title: `Sidang ke-${data?.session_number ?? "-"}`,
            subtitle: data?.case_number ? `Pengaduan ${data.case_number}` : "Pengaduan belum bernomor",
            badges: (
              <Badge tone={COURT_TONE[status?.toLowerCase()] || "neutral"} dot>
                {statusLabel(status)}
              </Badge>
            ),
          }}
          rows={rows}
        >
          {canUpdate && status !== "Draft" && data?.date && (
            <div className="space-y-2 pt-1">
              <p className="text-sm font-semibold text-ink">Surat panggilan sidang</p>
              <p className="text-xs text-muted">Satu berkas berisi surat untuk pelapor, terlapor, anggota majelis, dan panitera. Surat yang sama dilampirkan pada email jadwal.</p>
              <Button size="sm" icon={FileText} href={getSummonsUrl(data.id)}>
                Unduh surat panggilan
              </Button>
            </div>
          )}
          {status !== "Draft" && (
            <div className="space-y-2 pt-1">
              <p className="text-sm font-semibold text-ink">Berita acara</p>
              <MinutesSection courtData={data} onChanged={refresh} />
            </div>
          )}
        </DetailRows>
      )}
    </FormModal>
  );
};

export default CourtViewDialog;
