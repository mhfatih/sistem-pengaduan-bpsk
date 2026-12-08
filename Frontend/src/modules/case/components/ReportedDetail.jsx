import React from "react";
import { Users, Building2 } from "lucide-react";
import SectionCard from "./SectionCard";
import { DescriptionList, EmptyState, cn } from "../../../ui";

const ReportedDetail = ({ caseId, reportedList = [], navigate, status }) => {
  // Tombol ubah hanya muncul bila status "Draft" atau "Rejected"
  const canEdit = status === "Draft" || status === "Rejected";
  const count = reportedList.length;
  // Kolom mengikuti jumlah terlapor agar kartu mengisi lebar penuh: 1 kartu penuh, 2 atau 4 kartu dua kolom, selainnya tiga kolom.
  const gridCols = count === 1 ? "" : count % 3 === 0 || count > 4 ? "md:grid-cols-2 lg:grid-cols-3" : "md:grid-cols-2";

  return (
    <SectionCard icon={Users} title="Daftar pihak terlapor" subtitle="Entitas usaha atau perorangan yang dilaporkan" canEdit={canEdit} onEdit={() => navigate(`/cases/${caseId}/reported`)}>
      {count === 0 ? (
        <EmptyState icon={Building2} title="Belum ada pihak terlapor yang direkam" className="py-8" />
      ) : (
        <div className={cn("grid grid-cols-1 gap-4", gridCols)}>
          {reportedList.map((item, idx) => (
            <div key={item.id || idx} className="rounded-card border border-line p-4">
              <div className="flex items-center gap-3 border-b border-line pb-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-accent-soft text-accent-ink">
                  <Building2 size={17} />
                </span>
                <p className="min-w-0 flex-1 truncate font-semibold text-ink" title={item.company}>
                  {item.company || "Nama usaha belum diisi"}
                </p>
                <span className="rounded bg-subtle px-2 py-0.5 text-xs font-semibold text-muted">#{item.sort_order || idx + 1}</span>
              </div>
              <DescriptionList
                columns={count === 1 ? 2 : 1}
                items={[
                  ["Pemilik/pengurus", item.owner],
                  ["Telepon", item.phone],
                  ["Email", item.email],
                  ["Wilayah", item.city_name ? `${item.city_name}${item.postal_code ? ` (${item.postal_code})` : ""}` : null],
                  ["Alamat lengkap", item.address, { span: 2 }],
                ]}
              />
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
};

export default ReportedDetail;
