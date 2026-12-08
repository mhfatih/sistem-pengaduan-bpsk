import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getById, getReporter, getReported, getComplaint, getChronology, getCourts, sendCase, withdrawCase } from "../api";

import CaseDetail from "../components/CaseDetail";
import ReporterDetail from "../components/ReporterDetail";
import ReportedDetail from "../components/ReportedDetail";
import ComplaintDetail from "../components/ComplaintDetail";
import ChronologyDetail from "../components/ChronologyDetail";
import CaseCourtTable from "../components/CaseCourtTable";
import ScheduleDialog from "../../court/components/ScheduleDialog";
import CaseActions from "../components/CaseActions";
import ConfirmModal from "../../../shared/components/ConfirmModal";
import { useFetch } from "../../../shared/hooks/useFetch";
import { useAuth } from "../../../shared/hooks/useAuth";
import { useToast } from "../../../shared/hooks/useToast";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { CASE_STEPS, computeCaseStepCompletion, getActiveStepLimit } from "../utils/caseSteps";
import { Page, PageHeader, PageError, PageLoading } from "../../../ui";

const EMPTY_CASE_DATA = { caseInfo: null, reporter: null, reportedList: [], complaint: null, chronology: null, courts: [] };

const DetailPage = () => {
  usePageTitle("Detail Pengaduan");
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: fetchedData, loading, error, refetch: fetchAllCaseData } = useFetch(
    async () => {
      const [resCase, resReporter, resReported, resComplaint, resChronology, resCourts] = await Promise.all([
        getById(id).catch(() => ({ data: null })),
        getReporter(id).catch(() => ({ data: null })),
        getReported(id).catch(() => ({ data: [] })),
        getComplaint(id).catch(() => ({ data: null })),
        getChronology(id).catch(() => ({ data: null })),
        getCourts(id).catch(() => ({ data: [] })),
      ]);

      return {
        caseInfo: resCase?.data || null,
        reporter: resReporter?.data || null,
        reportedList: resReported?.data || [],
        complaint: resComplaint?.data || null,
        chronology: resChronology?.data || null,
        courts: resCourts?.data || [],
      };
    },
    [id],
    { skip: !id, errorPrefix: "Gagal memuat seluruh informasi data pengaduan" }
  );

  const data = fetchedData || EMPTY_CASE_DATA;
  const [sending, setSending] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false); // popup tambah persidangan
  const [activeModal, setActiveModal] = useState(null); // 'send' | 'withdraw' | null

  const { user, permissions: userPermissions } = useAuth();
  const toast = useToast();

  // Cuma bisa diakses kalau empat bagian sudah lengkap; kalau belum dan masih bisa diedit, dilempar ke langkah pertama yang kosong
  const draftStatus = data.caseInfo?.status;
  const stepCompletion = computeCaseStepCompletion(data.caseInfo, data.reportedList);
  const stepActiveLimit = getActiveStepLimit(stepCompletion);
  const isDraftLike = draftStatus === "Draft" || draftStatus === "Rejected";

  useEffect(() => {
    if (!loading && !error && isDraftLike && stepActiveLimit < CASE_STEPS.length) {
      navigate(`/cases/${id}/${CASE_STEPS[stepActiveLimit].path}`, { replace: true });
    }
  }, [loading, error, isDraftLike, stepActiveLimit, id, navigate]);

  const handleConfirmSendCase = async () => {
    try {
      setSending(true);
      await sendCase(id);
      setActiveModal(null);
      navigate("/cases");
    } catch (err) {
      toast.error("Gagal mengirim pengaduan: " + err.message);
    } finally {
      setSending(false);
    }
  };

  const handleConfirmWithdrawCase = async () => {
    try {
      setWithdrawing(true);
      await withdrawCase(id);
      setActiveModal(null);
      await fetchAllCaseData();
      toast.success("Pengaduan berhasil dicabut");
    } catch (err) {
      toast.error("Gagal mencabut pengaduan: " + err.message);
    } finally {
      setWithdrawing(false);
    }
  };

  if (loading) return <PageLoading text="Memuat berkas perkara..." />;
  if (error) return <PageError message={error} />;
  if (isDraftLike && stepActiveLimit < CASE_STEPS.length) return null;

  const isActionDisabled = sending || withdrawing;
  const currentStatus = data.caseInfo?.status;

  return (
    <Page>
      <PageHeader title="Detail Pengaduan" description="Rincian lengkap informasi dan status penanganan pengaduan." back="/cases" />

      <CaseDetail caseId={id} caseData={data.caseInfo} navigate={navigate} status={currentStatus} />

      {/* Daftar persidangan dan hasilnya di atas supaya hasil sidang langsung terlihat tanpa menggulir ke bawah */}
      {(currentStatus === "In Progress" || currentStatus === "Completed") && (
        <CaseCourtTable loading={loading} data={data.courts} caseId={id} status={currentStatus} receivedAt={data.caseInfo?.submitted_at || data.caseInfo?.verified_at} onRefresh={fetchAllCaseData} onAddCourt={() => setScheduleOpen(true)} userPermissions={userPermissions} />
      )}

      {/* Urutan mengikuti urutan pengisian: pelapor, terlapor, pengaduan, kronologi */}
      <ReporterDetail caseId={id} reporterData={data.reporter} navigate={navigate} status={currentStatus} />
      <ReportedDetail caseId={id} reportedList={data.reportedList} navigate={navigate} status={currentStatus} />
      <ComplaintDetail caseId={id} complaintData={data.complaint} navigate={navigate} status={currentStatus} />
      <ChronologyDetail caseId={id} chronologyData={data.chronology} navigate={navigate} status={currentStatus} />

      <CaseActions
        id={id}
        navigate={navigate}
        currentStatus={currentStatus}
        isActionDisabled={isActionDisabled}
        sending={sending}
        withdrawing={withdrawing}
        isOwner={!!user && data.caseInfo?.user_id === user.id}
        handleSendCase={() => setActiveModal("send")}
        handleWithdrawCase={() => setActiveModal("withdraw")}
        handleScheduleCase={() => setScheduleOpen(true)}
        userPermissions={userPermissions}
      />

      {scheduleOpen && (
        <ScheduleDialog
          presetCase={{ id, case_number: data.caseInfo?.case_number, reporter_name: data.caseInfo?.reporter_name, status: data.caseInfo?.status, work_area_id: data.caseInfo?.work_area_id, submitted_at: data.caseInfo?.submitted_at, verified_at: data.caseInfo?.verified_at }}
          onClose={() => setScheduleOpen(false)}
          onSaved={() => {
            setScheduleOpen(false);
            fetchAllCaseData();
          }}
        />
      )}

      <ConfirmModal
        isOpen={activeModal === "send"}
        title="Kirim Berkas Pengaduan"
        message="Apakah Anda yakin ingin mengirim pengaduan ini? Pastikan seluruh data pelapor, terlapor, pengaduan, dan kronologi sudah benar."
        confirmText="Ya, kirim pengaduan"
        variant="info"
        isLoading={sending}
        onConfirm={handleConfirmSendCase}
        onClose={() => setActiveModal(null)}
      />

      <ConfirmModal
        isOpen={activeModal === "withdraw"}
        title="Cabut Berkas Pengaduan"
        message="Apakah Anda yakin ingin mencabut berkas pengaduan ini? Pengaduan yang dicabut akan dihentikan dari sistem secara permanen."
        confirmText="Ya, cabut pengaduan"
        cancelText="Kembali"
        variant="danger"
        isLoading={withdrawing}
        onConfirm={handleConfirmWithdrawCase}
        onClose={() => setActiveModal(null)}
      />
    </Page>
  );
};

export default DetailPage;
