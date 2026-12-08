import React, { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getChronology } from "../api";
import ChronologyForm from "../components/ChronologyForm";
import StepPage from "../components/StepPage";
import { useFetch } from "../../../shared/hooks/useFetch";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { useCaseSteps } from "../hooks/useCaseSteps";
import { CASE_STEPS } from "../utils/caseSteps";
import { PageError, PageLoading } from "../../../ui";

const STEP_INDEX = CASE_STEPS.findIndex((s) => s.path === "chronology");

const ChronologyPage = () => {
  usePageTitle("Kronologi dan Tuntutan");
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: chronology, loading, error, refetch } = useFetch(
    () => getChronology(id).then((res) => res?.data || null).catch(() => null),
    [id],
    { skip: !id, errorPrefix: "Gagal mengambil data kronologi" }
  );

  const { status, completion, activeLimit, loading: stepsLoading } = useCaseSteps(id);
  const canEdit = !status || status === "Draft" || status === "Rejected";

  useEffect(() => {
    if (!stepsLoading && canEdit && STEP_INDEX > activeLimit) {
      navigate(`/cases/${id}/${CASE_STEPS[activeLimit].path}`, { replace: true });
    }
  }, [stepsLoading, canEdit, activeLimit, id, navigate]);

  if (loading || stepsLoading) return <PageLoading text="Memuat data kronologi..." />;
  if (error) return <PageError message={error} />;
  if (canEdit && STEP_INDEX > activeLimit) return null;

  const showStepper = canEdit && activeLimit < CASE_STEPS.length;
  const backTo = showStepper ? "/cases" : `/cases/${id}/view`;

  return (
    <StepPage id={id} title="Kronologi dan Tuntutan" description="Perbarui narasi kronologi kejadian dan bentuk tuntutan konsumen." currentPath="chronology" showStepper={showStepper} completion={completion} activeLimit={activeLimit} backTo={backTo}>
      <ChronologyForm id={id} chronologyData={chronology} onRefresh={refetch} backTo={backTo} />
    </StepPage>
  );
};

export default ChronologyPage;
