import React from "react";
import { User } from "lucide-react";
import { getFileUrl } from "../api";
import FilePreview from "../../../shared/components/FilePreview";
import SectionCard, { BlockLabel, TextBlock } from "./SectionCard";
import { Badge, DescriptionList } from "../../../ui";

const formatGender = (gender) => {
  if (!gender) return null;
  if (gender === "Male") return "Laki-laki";
  if (gender === "Female") return "Perempuan";
  return gender;
};

const ReporterDetail = ({ caseId, reporterData, navigate, status }) => {
  // Tombol ubah hanya muncul bila status "Draft" atau "Rejected"
  const canEdit = status === "Draft" || status === "Rejected";
  const d = reporterData;

  return (
    <SectionCard icon={User} title="Profil pihak pelapor" subtitle="Data identitas lengkap pelapor" canEdit={canEdit} onEdit={() => navigate(`/cases/${caseId}/reporter`)}>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-muted">Nama lengkap</p>
          <p className="text-base font-semibold text-ink">{d?.reporter_name || "-"}</p>
        </div>
        <div className="flex items-center gap-2">
          {d?.reporter_gender && <Badge tone="neutral">{formatGender(d.reporter_gender)}</Badge>}
          {d?.reporter_age && <Badge tone="neutral">{d.reporter_age} tahun</Badge>}
        </div>
      </div>

      <DescriptionList
        columns={2}
        items={[
          ["Nomor NIK (KTP)", d?.reporter_nik],
          ["No. handphone / WhatsApp", d?.reporter_phone],
          ["Alamat email", d?.reporter_email],
          ["Wilayah dan kode pos", d?.city_name ? `${d.city_name}${d.reporter_postal_code ? ` (${d.reporter_postal_code})` : ""}` : null],
        ]}
      />

      <div className="mt-3 grid gap-4 border-t border-line pt-4 lg:grid-cols-3">
        <div>
          <BlockLabel>Alamat lengkap domisili</BlockLabel>
          <TextBlock empty="Belum melengkapi alamat domisili.">{d?.reporter_address}</TextBlock>
        </div>
        <div>
          <BlockLabel>Berkas KTP</BlockLabel>
          <FilePreview path={d?.reporter_ktp_file} url={caseId && d?.reporter_ktp_file ? getFileUrl(caseId, "reporter_ktp_file") : null} />
        </div>
        <div>
          <BlockLabel>Dokumen pendukung pelapor</BlockLabel>
          <FilePreview emptyText="" path={d?.reporter_contextual_file} url={caseId && d?.reporter_contextual_file ? getFileUrl(caseId, "reporter_contextual_file") : null} />
        </div>
      </div>
    </SectionCard>
  );
};

export default ReporterDetail;
