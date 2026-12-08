import React from "react";
import { useParams } from "react-router-dom";
import { getReporter } from "../api";
import ReporterForm from "../components/ReporterForm";
import StepPage from "../components/StepPage";
import { useFetch } from "../../../shared/hooks/useFetch";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { useCaseSteps } from "../hooks/useCaseSteps";
import { CASE_STEPS } from "../utils/caseSteps";
import { PageError, PageLoading } from "../../../ui";

const ReporterPage = () => {
  usePageTitle("Data Pelapor");
  const { id } = useParams();

  const { data: reporter, loading, error, refetch } = useFetch(
    () => getReporter(id).then((res) => res?.data || null).catch(() => null),
    [id],
    { skip: !id, errorPrefix: "Gagal mengambil data pelapor" }
  );

  const { status, completion, activeLimit, loading: stepsLoading } = useCaseSteps(id);

  // Pelapor langkah pertama, nggak butuh pengalihan seperti tiga langkah lainnya
  const canEdit = !status || status === "Draft" || status === "Rejected";

  if (loading || stepsLoading) return <PageLoading text="Memuat data pelapor..." />;
  if (error) return <PageError message={error} />;

  // Stepper cuma tampil saat pengisian awal; kalau sudah lengkap (termasuk revisi setelah ditolak) diperlakukan seperti form ubah biasa
  const showStepper = canEdit && activeLimit < CASE_STEPS.length;

  // Selama stepper tampil, /view belum bisa diakses, jadi Kembali/Batal nggak boleh menunjuk ke sana
  const backTo = showStepper ? "/cases" : `/cases/${id}/view`;

  return (
    <StepPage id={id} title="Data Pelapor" description="Perbarui data identitas pelapor pengaduan." currentPath="reporter" showStepper={showStepper} completion={completion} activeLimit={activeLimit} backTo={backTo}>
      <ReporterForm id={id} reporterData={reporter} onRefresh={refetch} backTo={backTo} />
    </StepPage>
  );
};

export default ReporterPage;
