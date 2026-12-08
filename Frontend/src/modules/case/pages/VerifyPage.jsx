import React from "react";
import { useParams } from "react-router-dom";
import { getById } from "../api";
import VerifyForm from "../components/VerifyForm";
import { useFetch } from "../../../shared/hooks/useFetch";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { Page, PageHeader, PageError, PageLoading } from "../../../ui";

const VerifyPage = () => {
  usePageTitle("Verifikasi Pengaduan");
  const { id } = useParams();

  const { loading, error } = useFetch(() => getById(id).then((res) => res?.data || null), [id], {
    skip: !id,
    errorPrefix: "Gagal mengambil informasi riwayat pengaduan",
  });

  if (loading) return <PageLoading text="Memuat berkas perkara..." />;
  if (error) return <PageError message={error} />;

  return (
    <Page width="4xl">
      <PageHeader title="Verifikasi Kelayakan Pengaduan" description="Tinjau kelengkapan berkas dan tetapkan hasil verifikasi pengaduan." back={`/cases/${id}/view`} />
      <VerifyForm caseId={id} />
    </Page>
  );
};

export default VerifyPage;
