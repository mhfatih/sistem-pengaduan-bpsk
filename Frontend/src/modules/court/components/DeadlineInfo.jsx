import React from "react";
import { Alert } from "../../../ui";
import { formatShortDate } from "../../../shared/utils/dateFormat";
import { FIRST_HEARING_WORKING_DAYS, SETTLEMENT_WORKING_DAYS, addWorkingDays, toDayString } from "../../../shared/utils/workingDays";

// Batas waktu persidangan menurut Kepmenperindag 350/MPP/Kep/12/2001, dihitung sejak pengaduan diajukan (atau disetujui bila
// tanggal pengajuan tidak tercatat): sidang pertama paling lambat hari kerja ke-7 (Pasal 26 ayat 3) dan penyelesaian paling lambat
// 21 hari kerja (Pasal 38). Hari libur nasional tidak diperhitungkan, jadi hanya berupa peringatan.
const DeadlineInfo = ({ receivedAt, isFirstHearing, date }) => {
  if (!receivedAt) return null;
  const base = String(receivedAt).slice(0, 10);
  const first = toDayString(addWorkingDays(base, FIRST_HEARING_WORKING_DAYS));
  const last = toDayString(addWorkingDays(base, SETTLEMENT_WORKING_DAYS));
  const overFirst = isFirstHearing && date && date > first;
  const overLast = date && date > last;

  return (
    <div className="space-y-2">
      <Alert tone="info">
        Pengaduan diterima {formatShortDate(base)}.{" "}
        {isFirstHearing && (
          <>
            Sidang pertama paling lambat {formatShortDate(first)} (hari kerja ke-{FIRST_HEARING_WORKING_DAYS}).{" "}
          </>
        )}
        Penyelesaian sengketa paling lambat {formatShortDate(last)} ({SETTLEMENT_WORKING_DAYS} hari kerja). Hari libur nasional tidak diperhitungkan.
      </Alert>
      {overFirst && <Alert tone="warn">Tanggal yang dipilih melewati batas sidang pertama (hari kerja ke-{FIRST_HEARING_WORKING_DAYS}). Jadwal tetap bisa disimpan.</Alert>}
      {overLast && <Alert tone="warn">Tanggal yang dipilih melewati batas penyelesaian {SETTLEMENT_WORKING_DAYS} hari kerja. Jadwal tetap bisa disimpan.</Alert>}
    </div>
  );
};

export default DeadlineInfo;
