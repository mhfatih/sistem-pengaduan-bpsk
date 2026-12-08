import React from "react";
import FilePreview from "../../../shared/components/FilePreview";
import { useObjectUrl } from "../../../shared/hooks/useObjectUrl";
import { Field } from "../../../ui";
import FilePicker from "../../../ui/FilePicker";

// Kolom unggah berkas: pratinjau berkas lama atau baru, tombol pilih/ganti, dan tanda "akan dihapus"
const FileField = ({
  label,
  hint,
  error,
  optional,
  description,
  file,
  onPick,
  onClearPicked,
  existingPath,
  existingUrl,
  removing,
  onRemoveExisting,
  disabled,
  accept = ".pdf,.jpg,.jpeg,.png",
  pickLabel = "Pilih file",
  changeLabel = "Ganti file",
}) => {
  const previewUrl = useObjectUrl(file);
  const hasExisting = !!existingPath && !removing;

  return (
    <Field label={optional ? `${label} (opsional)` : label} hint={hint} error={error}>
      {description && <p className="mb-2 text-xs leading-relaxed text-muted">{description}</p>}
      {file ? (
        <div className="mb-3">
          <FilePreview path={file.name} url={previewUrl} emptyText="" onRemove={onClearPicked} />
        </div>
      ) : (
        hasExisting && (
          <div className="mb-3">
            <FilePreview path={existingPath} url={existingUrl} emptyText="" onRemove={onRemoveExisting} />
          </div>
        )
      )}
      <FilePicker accept={accept} onChange={onPick} disabled={disabled} label={hasExisting ? changeLabel : pickLabel} selectedName={file?.name} removing={removing} />
    </Field>
  );
};

export default FileField;
