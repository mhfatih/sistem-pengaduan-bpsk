import React from "react";
import { Alert, Field, Select } from "../../../ui";

// Kehadiran para pihak, dipakai bareng form hasil sidang dan form ubah sidang
const AttendanceFields = ({ values, onChange, errors = {}, disabled }) => (
  <div className="space-y-3 border-t border-line pt-4 md:col-span-2">
    <div className="grid gap-4 md:grid-cols-2">
      <Field label="Kehadiran pelapor (konsumen)" error={errors.reporter_present} hint="Apakah konsumen (pelapor) hadir pada sidang ini.">
        <Select name="reporter_present" value={values.reporter_present} onChange={onChange} disabled={disabled} error={!!errors.reporter_present}>
          <option value="">-- Pilih kehadiran --</option>
          <option value="true">Hadir</option>
          <option value="false">Tidak hadir</option>
        </Select>
      </Field>
      <Field label="Kehadiran terlapor (pelaku usaha)" error={errors.reported_present} hint="Apakah pelaku usaha (terlapor) hadir pada sidang ini.">
        <Select name="reported_present" value={values.reported_present} onChange={onChange} disabled={disabled} error={!!errors.reported_present}>
          <option value="">-- Pilih kehadiran --</option>
          <option value="true">Hadir</option>
          <option value="false">Tidak hadir</option>
        </Select>
      </Field>
    </div>
    <Alert tone="info">
      Ketentuan (Pasal 36 Kepmenperindag 350/MPP/Kep/12/2001): bila salah satu pihak tidak hadir pada sidang pertama, majelis memberi kesempatan terakhir pada sidang kedua paling lambat 5 hari kerja kemudian. Pada sidang kedua, jika konsumen tidak hadir maka gugatan gugur, dan jika pelaku usaha tidak hadir maka gugatan dikabulkan tanpa kehadirannya.
    </Alert>
  </div>
);

export default AttendanceFields;
