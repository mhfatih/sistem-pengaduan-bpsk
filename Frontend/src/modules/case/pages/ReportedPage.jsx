import React, { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getReported } from "../api";
import ReportedForm from "../components/ReportedForm";
import StepPage from "../components/StepPage";
import { useFetch } from "../../../shared/hooks/useFetch";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { useCaseSteps } from "../hooks/useCaseSteps";
import { CASE_STEPS } from "../utils/caseSteps";
import { PageError, PageLoading } from "../../../ui";

const STEP_INDEX = CASE_STEPS.findIndex((s) => s.path === "reported");

const ReportedPage = () => {
  usePageTitle("Data Terlapor");
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: reportedList, loading, error } = useFetch(
    () => getReported(id).then((res) => res?.data || []).catch(() => []),
    [id],
    { skip: !id, errorPrefix: "Gagal mengambil data pihak terlapor" }
  );

  const { status, completion, activeLimit, loading: stepsLoading } = useCaseSteps(id);
  const canEdit = !status || status === "Draft" || status === "Rejected";

  // Bila langkah Pelapor belum lengkap, jangan biarkan melompat ke sini: kembalikan ke langkah yang seharusnya diisi dulu.
  useEffect(() => {
    if (!stepsLoading && canEdit && STEP_INDEX > activeLimit) {
      navigate(`/cases/${id}/${CASE_STEPS[activeLimit].path}`, { replace: true });
    }
  }, [stepsLoading, canEdit, activeLimit, id, navigate]);

  if (loading || stepsLoading) return <PageLoading text="Memuat data terlapor..." />;
  if (error) return <PageError message={error} />;
  if (canEdit && STEP_INDEX > activeLimit) return null;

  const showStepper = canEdit && activeLimit < CASE_STEPS.length;
  const backTo = showStepper ? "/cases" : `/cases/${id}/view`;

  return (
    <StepPage id={id} title="Data Terlapor" description="Kelola daftar entitas atau pihak yang dilaporkan dalam pengaduan ini." currentPath="reported" showStepper={showStepper} completion={completion} activeLimit={activeLimit} backTo={backTo}>
      <ReportedForm id={id} initialItems={reportedList} backTo={backTo} />
    </StepPage>
  );
};

export default ReportedPage;
