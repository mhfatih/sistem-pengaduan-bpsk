import React from "react";
import { Clock, Scale } from "lucide-react";
import SectionCard, { BlockLabel, TextBlock } from "./SectionCard";
import { Badge } from "../../../ui";

const ChronologyDetail = ({ caseId, chronologyData, navigate, status }) => {
  // Tombol ubah hanya muncul bila status "Draft" atau "Rejected"
  const canEdit = status === "Draft" || status === "Rejected";

  return (
    <SectionCard icon={Clock} title="Kronologi alur kejadian dan tuntutan" subtitle="Narasi alur peristiwa dan bentuk tuntutan konsumen" canEdit={canEdit} onEdit={() => navigate(`/cases/${caseId}/chronology`)}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-muted">Bentuk tuntutan konsumen</p>
          <p className="text-base font-semibold text-ink">{chronologyData?.demand_type || "-"}</p>
        </div>
        {chronologyData?.demand_type && (
          <Badge tone="accent" className="gap-1">
            <Scale size={12} /> Tuntutan respon
          </Badge>
        )}
      </div>
      <BlockLabel>Rincian narasi kejadian</BlockLabel>
      <TextBlock empty="Deskripsi narasi kejadian kronologi belum dimasukkan.">{chronologyData?.chronology}</TextBlock>
    </SectionCard>
  );
};

export default ChronologyDetail;
