import React from "react";
import { AlertCircle } from "lucide-react";
import { getFileUrl } from "../api";
import FilePreview from "../../../shared/components/FilePreview";
import SectionCard, { BlockLabel, TextBlock } from "./SectionCard";
import { Badge, DescriptionList } from "../../../ui";

const formatDate = (dateString) => {
  if (!dateString) return null;
  try {
    return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" }).format(new Date(dateString));
  } catch {
    return dateString;
  }
};

const ComplaintDetail = ({ caseId, complaintData, navigate, status }) => {
  // Tombol ubah hanya muncul bila status "Draft" atau "Rejected"
  const canEdit = status === "Draft" || status === "Rejected";
  const d = complaintData;
  const when = [formatDate(d?.complaint_date), d?.complaint_time ? `${d.complaint_time} WIB` : null].filter(Boolean).join(" · ");

  return (
    <SectionCard icon={AlertCircle} title="Materi pokok aduan" subtitle="Rincian kejadian dan materi sengketa konsumen" canEdit={canEdit} onEdit={() => navigate(`/cases/${caseId}/complaint`)}>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-muted">Jenis objek aduan</p>
          <p className="text-base font-semibold text-ink">{d?.complaint_type || "-"}</p>
        </div>
        {d?.complaint_loss && <Badge tone="accent">Kerugian {d.complaint_loss}</Badge>}
      </div>

      <DescriptionList
        columns={2}
        items={[
          ["Tanggal dan jam kejadian", when],
          ["Lokasi kejadian", d?.complaint_location],
          ["Bukti transaksi", d?.complaint_receipt],
          ["Keberadaan saksi", d?.complaint_witness ? `${d.complaint_witness}${d.complaint_witness_relation ? ` (${d.complaint_witness_relation})` : ""}` : null],
        ]}
      />

      <div className="mt-3 space-y-4 border-t border-line pt-4">
        <div>
          <BlockLabel>Rincian kerugian</BlockLabel>
          <TextBlock empty="Belum ada rincian kerugian.">{d?.complaint_statement}</TextBlock>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <BlockLabel>Berkas nota/bon</BlockLabel>
            <FilePreview path={d?.complaint_receipt_file} url={caseId && d?.complaint_receipt_file ? getFileUrl(caseId, "complaint_receipt_file") : null} />
          </div>
          {d?.complaint_evidence && d.complaint_evidence !== "Tidak Ada" && (
            <div>
              <BlockLabel>Berkas bukti lainnya</BlockLabel>
              <FilePreview path={d?.complaint_evidence_file} url={caseId && d?.complaint_evidence_file ? getFileUrl(caseId, "complaint_evidence_file") : null} />
            </div>
          )}
        </div>
      </div>
    </SectionCard>
  );
};

export default ComplaintDetail;
