import React, { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getComplaint } from "../api";
import ComplaintForm from "../components/ComplaintForm";
import StepPage from "../components/StepPage";
import { useFetch } from "../../../shared/hooks/useFetch";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { useCaseSteps } from "../hooks/useCaseSteps";
import { CASE_STEPS } from "../utils/caseSteps";
import { PageError, PageLoading } from "../../../ui";

const STEP_INDEX = CASE_STEPS.findIndex((s) => s.path === "complaint");

const ComplaintPage = () => {
  usePageTitle("Data Pengaduan");
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: complaint, loading, error, refetch } = useFetch(
    () => getComplaint(id).then((res) => res?.data || null).catch(() => null),
    [id],
    { skip: !id, errorPrefix: "Gagal mengambil data pengaduan" }
  );

  const { status, completion, activeLimit, loading: stepsLoading } = useCaseSteps(id);
  const canEdit = !status || status === "Draft" || status === "Rejected";

  useEffect(() => {
    if (!stepsLoading && canEdit && STEP_INDEX > activeLimit) {
      navigate(`/cases/${id}/${CASE_STEPS[activeLimit].path}`, { replace: true });
    }
  }, [stepsLoading, canEdit, activeLimit, id, navigate]);

  if (loading || stepsLoading) return <PageLoading text="Memuat data pengaduan..." />;
  if (error) return <PageError message={error} />;
  if (canEdit && STEP_INDEX > activeLimit) return null;

  const showStepper = canEdit && activeLimit < CASE_STEPS.length;
  const backTo = showStepper ? "/cases" : `/cases/${id}/view`;

  return (
    <StepPage id={id} title="Data Pengaduan" description="Perbarui rincian materi pokok pengaduan konsumen." currentPath="complaint" showStepper={showStepper} completion={completion} activeLimit={activeLimit} backTo={backTo}>
      <ComplaintForm id={id} complaintData={complaint} onRefresh={refetch} backTo={backTo} />
    </StepPage>
  );
};

export default ComplaintPage;
