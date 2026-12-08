import React from "react";
import CaseStepper from "./CaseStepper";
import { Page, PageHeader } from "../../../ui";

// Kerangka halaman satu langkah pengisian pengaduan: stepper (selama pengisian awal), judul, dan isi form.
const StepPage = ({ id, title, description, currentPath, showStepper, completion, activeLimit, backTo, children }) => {
  return (
    <Page width="4xl">
      {showStepper && <CaseStepper caseId={id} completion={completion} activeLimit={activeLimit} currentPath={currentPath} />}
      <PageHeader title={title} description={description} back={backTo} />
      {children}
    </Page>
  );
};

export default StepPage;
