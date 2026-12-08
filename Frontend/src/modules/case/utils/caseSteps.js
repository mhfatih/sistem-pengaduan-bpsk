import { getById, getReported } from "../api";

export const CASE_STEPS = [
  { key: "reporter", label: "Pelapor", path: "reporter" },
  { key: "reported", label: "Terlapor", path: "reported" },
  { key: "complaint", label: "Pengaduan", path: "complaint" },
  { key: "chronology", label: "Kronologi", path: "chronology" },
];

// Reporter/Complaint/Chronology cuma kolom nullable di cases, jadi dicek dari field-nya; Reported tabel anak, cukup cek ada isinya
export const computeCaseStepCompletion = (caseData, reportedList) => [
  !!caseData?.reporter_name,
  (reportedList || []).length > 0,
  !!caseData?.complaint_type,
  !!caseData?.chronology,
];

// Index step pertama yang belum lengkap; kalau semua lengkap balikin CASE_STEPS.length
export const getActiveStepLimit = (completion) => {
  const idx = completion.findIndex((done) => !done);
  return idx === -1 ? CASE_STEPS.length : idx;
};

// Dipanggil setelah form step tersimpan: arahkan ke step kosong berikutnya, atau ke /view kalau keempatnya lengkap
export const fetchNextStepPath = async (caseId) => {
  const [caseData, reportedList] = await Promise.all([
    getById(caseId).then((res) => res?.data || null).catch(() => null),
    getReported(caseId).then((res) => res?.data || []).catch(() => []),
  ]);
  const completion = computeCaseStepCompletion(caseData, reportedList);
  const limit = getActiveStepLimit(completion);
  if (limit >= CASE_STEPS.length) return `/cases/${caseId}/view`;
  return `/cases/${caseId}/${CASE_STEPS[limit].path}`;
};
