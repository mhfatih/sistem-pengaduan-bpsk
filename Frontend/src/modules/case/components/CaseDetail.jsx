import React, { useState } from "react";
import { Shield, AlertTriangle, ChevronDown, History, Download, Hash, MapPin, Banknote, Info } from "lucide-react";
import { getCasePdfUrl, getFileUrl } from "../api";
import { statusLabel } from "../../../shared/utils/statusLabel";
import { decisionLabel } from "../../../shared/utils/decisionLabel";
import { Alert, Badge, Button, Card, CardHeader, CASE_TONE, cn } from "../../../ui";

const formatRupiah = (n) => (n == null ? "-" : new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n));

const formatDate = (dateString) => {
  if (!dateString) return null;
  return new Date(dateString).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

const Fact = ({ icon: Icon, label, children, sub }) => (
  <div className="rounded-card border border-line bg-subtle/40 px-4 py-3">
    <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
      <Icon size={13} /> {label}
    </p>
    <div className="mt-1 text-sm font-semibold text-ink">{children}</div>
    {sub && <p className="mt-0.5 text-xs leading-relaxed text-muted">{sub}</p>}
  </div>
);

const TIMELINE = [
  ["Dibuat", "created_at", "created_by_name"],
  ["Dikirim", "submitted_at", "submitted_by_name"],
  ["Diverifikasi", "verified_at", "verified_by_name"],
  ["Diproses", "processed_at", "processed_by_name"],
  ["Selesai", "completed_at", "completed_by_name"],
];

const CaseDetail = ({ caseId, caseData }) => {
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const isRejected = caseData?.status === "Rejected";
  // Riwayat penolakan hanya ditampilkan selama berkas belum diterima (Ditolak / Diajukan ulang); datanya tetap tersimpan.
  const showRejections = ["Rejected", "Submitted"].includes(caseData?.status);
  const rejections = showRejections ? caseData?.rejections || [] : [];

  return (
    <Card>
      <CardHeader
        icon={Shield}
        title="Informasi pengaduan dasar"
        subtitle="Rincian identitas dan status registrasi berkas"
        actions={
          <>
            {caseData?.case_number && (
              <Button size="sm" icon={Download} href={getCasePdfUrl(caseId)}>
                Berkas pengaduan
              </Button>
            )}
            {caseData?.court_file && (
              <Button size="sm" icon={Download} href={getFileUrl(caseId, "court_file")}>
                Berkas putusan
              </Button>
            )}
          </>
        }
      />

      <div className="space-y-4 p-5">
        <div className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2", caseData?.loss_amount != null ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
          <Fact icon={Hash} label="Nomor perkara">
            {caseData?.case_number || "Belum terdaftar"}
          </Fact>
          <Fact icon={MapPin} label="Wilayah perkara" sub={caseData?.work_area_address}>
            {caseData?.work_area_name || "-"}
          </Fact>
          <Fact icon={Info} label="Status terakhir">
            <Badge tone={CASE_TONE[caseData?.status || "Draft"]} dot>
              {statusLabel(caseData?.status || "Draft")}
            </Badge>
          </Fact>
          {caseData?.loss_amount != null && (
            <Fact icon={Banknote} label="Total kerugian">
              {formatRupiah(caseData.loss_amount)}
            </Fact>
          )}
        </div>

        {/* Hasil putusan akhir: hasil tiap sidang ada di tabel Daftar Persidangan di bawah kartu ini */}
        {caseData?.decision && (
          <Alert tone="ok" title="Hasil putusan">
            {decisionLabel(caseData.decision)}
          </Alert>
        )}

        {/* Riwayat penolakan: setiap penolakan berkas beserta alasannya, termasuk yang sudah diajukan ulang */}
        {rejections.length > 0 && (
          <div className={cn("space-y-2 rounded-card border px-4 py-3", isRejected ? "border-bad/25 bg-bad-soft" : "border-warn/25 bg-warn-soft")}>
            <div className={cn("flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider", isRejected ? "text-bad-ink" : "text-warn-ink")}>
              <span className="flex items-center gap-1.5">
                <AlertTriangle size={14} className="shrink-0" />
                {isRejected ? "Berkas ditolak" : "Riwayat penolakan berkas"}
              </span>
              <span className="rounded-full bg-surface/70 px-2 py-0.5 text-[11px] font-medium normal-case tracking-normal">Ditolak {rejections.length} kali</span>
            </div>
            <ol className="space-y-1.5">
              {rejections.map((r, i) => (
                <li key={r.id} className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface/80 text-[11px] font-bold text-ink">{i + 1}</span>
                  <div className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
                    <p className="whitespace-pre-line text-sm leading-snug text-ink">{r.reason}</p>
                    <p className="shrink-0 text-[11px] text-muted">
                      {formatDate(r.rejected_at) || "-"} · oleh {r.rejected_by_name || "-"}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* Riwayat jejak berkas (audit log) */}
        <div className="border-t border-line pt-2">
          <button
            type="button"
            onClick={() => setIsHistoryOpen((v) => !v)}
            className="flex w-full items-center justify-between py-2 text-xs font-semibold uppercase tracking-wider text-muted transition hover:text-ink"
          >
            <span className="flex items-center gap-2">
              <History size={14} /> Riwayat jejak berkas (audit log)
            </span>
            <ChevronDown size={16} className={cn("transition-transform duration-200", isHistoryOpen && "rotate-180")} />
          </button>

          {isHistoryOpen && (
            <ol className="relative mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {TIMELINE.map(([label, atKey, byKey]) => (
                <li key={label} className="rounded-control border border-line bg-subtle/40 p-3">
                  <p className="text-xs font-medium text-muted">{label}</p>
                  <p className="mt-1 text-xs font-semibold text-ink">{formatDate(caseData?.[atKey]) || "-"}</p>
                  <p className="mt-0.5 truncate text-[11px] text-muted">
                    Oleh: <span className="font-medium text-ink">{caseData?.[byKey] || "-"}</span>
                  </p>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </Card>
  );
};

export default CaseDetail;
