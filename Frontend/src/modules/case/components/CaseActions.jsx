import React from "react";
import { Send, CheckCircle, CalendarPlus, XCircle, ShieldAlert } from "lucide-react";
import { Button, Card, cn } from "../../../ui";

const ActionPanel = ({ icon: Icon, tone = "accent", title, description, children }) => (
  <Card className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
    <div className="flex items-center gap-3.5">
      <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-control", tone === "bad" ? "bg-bad-soft text-bad-ink" : "bg-accent-soft text-accent-ink")}>
        <Icon size={19} />
      </span>
      <div>
        <h4 className="text-sm font-semibold text-ink">{title}</h4>
        <p className="mt-0.5 text-sm text-muted">{description}</p>
      </div>
    </div>
    <div className="w-full sm:w-auto">{children}</div>
  </Card>
);

const CaseActions = ({
  id,
  navigate,
  currentStatus,
  isActionDisabled,
  sending,
  withdrawing,
  handleSendCase,
  handleWithdrawCase,
  handleScheduleCase,
  userPermissions = [],
  isOwner = false,
}) => {
  const canUpdateCase = userPermissions.includes("cases.update");

  return (
    <div className="space-y-4">
      {/* Kirim pengaduan: status "Draft" atau "Rejected" */}
      {(currentStatus === "Draft" || currentStatus === "Rejected") && (
        <ActionPanel icon={Send} title="Kirim berkas pengaduan" description="Pastikan seluruh data pelapor, terlapor, pengaduan, dan kronologi sudah benar sebelum melanjutkan.">
          <Button variant="primary" block icon={Send} onClick={handleSendCase} disabled={isActionDisabled} loading={sending}>
            {sending ? "Mengirim..." : "Kirim pengaduan"}
          </Button>
        </ActionPanel>
      )}

      {/* Verifikasi: status "Submitted" dan punya izin 'cases.update' */}
      {currentStatus === "Submitted" && canUpdateCase && (
        <ActionPanel icon={CheckCircle} title="Verifikasi berkas perkara" description="Tinjau kevalidan dokumen dan kelengkapan berkas, lalu tetapkan hasil verifikasi pengaduan ini.">
          <Button variant="primary" block icon={CheckCircle} onClick={() => navigate(`/cases/${id}/verify`)} disabled={isActionDisabled}>
            Verifikasi pengaduan
          </Button>
        </ActionPanel>
      )}

      {/* Jadwalkan sidang: status Approved dan izin cases.update; status jadi Diproses saat sidang pertama dijadwalkan */}
      {currentStatus === "Approved" && canUpdateCase && (
        <ActionPanel icon={CalendarPlus} title="Jadwalkan sidang pertama" description="Pengaduan telah lolos verifikasi. Status berubah menjadi Diproses setelah sidang pertama dijadwalkan.">
          <Button variant="primary" block icon={CalendarPlus} onClick={handleScheduleCase} disabled={isActionDisabled}>
            Jadwalkan sidang
          </Button>
        </ActionPanel>
      )}

      {/* Selesaikan pengaduan: status "In Progress" dan punya izin 'cases.update' */}
      {currentStatus === "In Progress" && canUpdateCase && (
        <ActionPanel icon={ShieldAlert} title="Selesaikan pengaduan" description="Tutup berkas perkara ini secara permanen dengan melampirkan hasil keputusan atau resolusi akhir pengaduan.">
          <Button variant="primary" block icon={ShieldAlert} onClick={() => navigate(`/cases/${id}/complete`)} disabled={isActionDisabled}>
            Selesaikan pengaduan
          </Button>
        </ActionPanel>
      )}

      {/* Cabut pengaduan: hanya pelapor, dan bukan Draft/Rejected/Withdrawn/Completed */}
      {isOwner && !["Draft", "Rejected", "Withdrawn", "Completed"].includes(currentStatus) && (
        <ActionPanel icon={XCircle} tone="bad" title="Cabut berkas pengaduan" description="Hentikan jalannya pengaduan secara langsung. Berkas perkara akan ditandai sebagai dicabut di sistem.">
          <Button variant="danger" block icon={XCircle} onClick={handleWithdrawCase} disabled={isActionDisabled} loading={withdrawing}>
            {withdrawing ? "Mencabut..." : "Cabut pengaduan"}
          </Button>
        </ActionPanel>
      )}
    </div>
  );
};

export default CaseActions;
