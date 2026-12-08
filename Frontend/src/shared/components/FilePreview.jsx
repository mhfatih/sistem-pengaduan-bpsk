import React from "react";
import { FileText, ExternalLink, Trash2 } from "lucide-react";
import { fileExtension } from "../utils/fileRef";
import { Button } from "../../ui";

const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png"];

// Pratinjau berkas: gambar jadi thumbnail, selain itu tautan. onRemove opsional, cuma muncul di form edit
const FilePreview = ({ path, url, emptyText = "Belum ada berkas diunggah.", onRemove }) => {
  if (!path) return <p className="text-sm italic text-faint">{emptyText}</p>;

  const isImage = IMAGE_EXTENSIONS.includes(fileExtension(path));
  const removeButton = onRemove && (
    <Button size="sm" variant="danger-soft" icon={Trash2} onClick={onRemove}>
      Hapus
    </Button>
  );

  if (isImage) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <a href={url} target="_blank" rel="noopener noreferrer" className="group inline-block overflow-hidden rounded-card border border-line">
          <img src={url} alt="Pratinjau berkas" className="h-28 w-auto object-cover transition group-hover:opacity-90" />
        </a>
        {removeButton}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-control border border-line bg-subtle px-3 py-2 text-sm font-medium text-ink transition hover:bg-line/60"
      >
        <FileText size={16} className="text-muted" />
        Lihat berkas (PDF)
        <ExternalLink size={13} className="text-faint" />
      </a>
      {removeButton}
    </div>
  );
};

export default FilePreview;
