import React from "react";
import { get } from "../api";
import ConfigForm from "../components/ConfigForm";
import { useFetch } from "../../../shared/hooks/useFetch";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { Page, PageHeader, PageLoading, PageError } from "../../../ui";

const ConfigPage = () => {
  usePageTitle("Konfigurasi");
  const { data: config, loading, error, refetch } = useFetch(() => get().then((res) => res.data), [], {
    errorPrefix: "Gagal mengambil data konfigurasi",
  });

  return (
    <Page width="4xl">
      <PageHeader title="Konfigurasi" description="Kelola identitas aplikasi, kontak, tampilan beranda, dan berkas branding." />
      {loading ? <PageLoading text="Memuat konfigurasi..." /> : error ? <PageError message={error} onRetry={refetch} /> : <ConfigForm configData={config} onRefresh={refetch} />}
    </Page>
  );
};

export default ConfigPage;
