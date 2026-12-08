import React, { useRef } from "react";
import { Upload, Check } from "lucide-react";
import { cn } from "./cn";
import Button from "./Button";

// Tombol pilih berkas. selectedName = nama berkas baru, removing = berkas lama akan dihapus saat disimpan
const FilePicker = ({ accept, onChange, disabled, label = "Pilih file", selectedName, removing, className }) => {
  const ref = useRef(null);
  return (
    <div className={cn("flex flex-wrap items-center gap-3", className)}>
      <input ref={ref} type="file" accept={accept} onChange={onChange} disabled={disabled} className="hidden" />
      <Button size="sm" icon={Upload} disabled={disabled} onClick={() => ref.current?.click()}>
        {label}
      </Button>
      {selectedName && (
        <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-medium text-ok">
          <Check size={14} className="shrink-0" />
          <span className="truncate">{selectedName}</span>
        </span>
      )}
      {removing && !selectedName && <span className="text-xs font-medium text-bad">Berkas akan dihapus</span>}
    </div>
  );
};

export default FilePicker;
