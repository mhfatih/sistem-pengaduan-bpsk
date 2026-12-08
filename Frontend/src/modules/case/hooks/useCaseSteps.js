import { useMemo } from "react";
import { getById, getReported } from "../api";
import { useFetch } from "../../../shared/hooks/useFetch";
import { computeCaseStepCompletion, getActiveStepLimit } from "../utils/caseSteps";

// Dipakai di 4 halaman step buat render stepper dan nentuin step yang boleh diakses
export const useCaseSteps = (id) => {
  const { data, loading } = useFetch(
    () =>
      Promise.all([
        getById(id).then((res) => res?.data || null).catch(() => null),
        getReported(id).then((res) => res?.data || []).catch(() => []),
      ]).then(([caseData, reportedList]) => ({ caseData, reportedList })),
    [id],
    { skip: !id, errorPrefix: "Gagal memuat status langkah pengaduan" }
  );

  const completion = useMemo(
    () => computeCaseStepCompletion(data?.caseData, data?.reportedList),
    [data]
  );
  const activeLimit = useMemo(() => getActiveStepLimit(completion), [completion]);

  return {
    status: data?.caseData?.status,
    completion,
    activeLimit,
    loading,
  };
};
