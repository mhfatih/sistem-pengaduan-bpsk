import React from "react";
import { useParams } from "react-router-dom";
import { getById } from "../api";
import CompleteForm from "../components/CompleteForm";
import { useFetch } from "../../../shared/hooks/useFetch";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { Page, PageHeader, PageError, PageLoading } from "../../../ui";

const CompletePage = () => {
  usePageTitle("Penyelesaian Pengaduan");
  const { id } = useParams();

  const { loading, error } = useFetch(() => getById(id).then((res) => res?.data || null), [id], {
    skip: !id,
    errorPrefix: "Gagal mengambil informasi riwayat pengaduan",
  });

  if (loading) return <PageLoading text="Memuat berkas perkara..." />;
  if (error) return <PageError message={error} />;

  return (
    <Page width="4xl">
      <PageHeader title="Penyelesaian Pengaduan" description="Selesaikan berkas perkara dengan melampirkan hasil keputusan akhir." back={`/cases/${id}/view`} />
      <CompleteForm caseId={id} />
    </Page>
  );
};

export default CompletePage;
