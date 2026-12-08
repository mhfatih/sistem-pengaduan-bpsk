import React, { useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import FormModal from "../../../shared/components/FormModal";
import { useAuth } from "../../../shared/hooks/useAuth";
import { getReportUrl } from "../api";
import { Button, Field, Input, Select } from "../../../ui";

const STATUS_OPTIONS = [
  ["Submitted", "Diajukan"],
  ["Approved", "Disetujui"],
  ["In Progress", "Diproses"],
  ["Completed", "Selesai"],
  ["Withdrawn", "Dicabut"],
  ["Rejected", "Ditolak"],
];

// Popup unduh rekap pengaduan (CSV) untuk admin; dibuat di server sesuai wilayah kerja, tanpa draf
const ReportDialog = ({ onClose }) => {
  const { user } = useAuth();
  const work_areas = (user?.work_areas || []).map((r) => ({ id: r.work_area_id, name: r.work_area_name || r.name })).filter((r) => r.id && r.name);
  const [form, setForm] = useState({ dateFrom: "", dateTo: "", status: "", workAreaId: "" });
  const invalidRange = form.dateFrom && form.dateTo && form.dateFrom > form.dateTo;

  const set = (name) => (e) => setForm((prev) => ({ ...prev, [name]: e.target.value }));

  return (
    <FormModal title="Unduh laporan pengaduan" icon={FileSpreadsheet} moduleCode="cases" onClose={onClose} description="Rekap pengaduan dalam format CSV yang dapat dibuka di Excel.">
      <div className="space-y-5">
        <div className="grid gap-x-5 gap-y-5 md:grid-cols-2">
          <Field label="Tanggal masuk dari" hint="Kosongkan untuk semua tanggal.">
            <Input type="date" value={form.dateFrom} onChange={set("dateFrom")} />
          </Field>
          <Field label="Tanggal masuk sampai" error={invalidRange ? "Tanggal akhir tidak boleh sebelum tanggal awal" : undefined}>
            <Input type="date" value={form.dateTo} onChange={set("dateTo")} error={!!invalidRange} />
          </Field>
        </div>
        <Field label="Status" hint="Draf tidak disertakan dalam laporan.">
          <Select value={form.status} onChange={set("status")}>
            <option value="">Semua status</option>
            {STATUS_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        {work_areas.length > 1 && (
          <Field label="Wilayah kerja">
            <Select value={form.workAreaId} onChange={set("workAreaId")}>
              <option value="">Semua wilayah kerja saya</option>
              {work_areas.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button onClick={onClose}>Batal</Button>
          <Button variant="primary" icon={Download} href={invalidRange ? undefined : getReportUrl(form)} disabled={!!invalidRange} onClick={() => setTimeout(onClose, 300)}>
            Unduh laporan
          </Button>
        </div>
      </div>
    </FormModal>
  );
};

export default ReportDialog;
