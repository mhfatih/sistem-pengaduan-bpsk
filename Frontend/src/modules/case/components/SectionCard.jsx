import React from "react";
import { Pencil } from "lucide-react";
import { Button, Card, CardHeader } from "../../../ui";

// Kartu satu bagian pengaduan (pelapor, terlapor, pokok aduan, kronologi) dengan tombol "Ubah" di kanan atas.
const SectionCard = ({ icon, title, subtitle, canEdit, onEdit, children }) => (
  <Card>
    <CardHeader
      icon={icon}
      title={title}
      subtitle={subtitle}
      actions={
        canEdit && (
          <Button size="sm" icon={Pencil} onClick={onEdit}>
            Ubah
          </Button>
        )
      }
    />
    <div className="p-5">{children}</div>
  </Card>
);

export const BlockLabel = ({ children }) => <p className="mb-1.5 text-xs font-medium text-muted">{children}</p>;

export const TextBlock = ({ children, empty }) => (
  <p className="whitespace-pre-line rounded-control bg-subtle/70 p-3 text-sm leading-relaxed text-ink">{children || <span className="text-faint">{empty}</span>}</p>
);

export default SectionCard;
