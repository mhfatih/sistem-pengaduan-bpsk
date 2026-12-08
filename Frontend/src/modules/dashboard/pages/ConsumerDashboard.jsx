import React from "react";
import { useNavigate } from "react-router-dom";
import { FileText, Gavel, Clock, ArrowRight, AlertCircle, PlusCircle, UserPlus, FileCheck2, Scale, BadgeCheck, Phone, Mail, HelpCircle } from "lucide-react";
import * as api from "../api";
import { useAuth } from "../../../shared/hooks/useAuth";
import { useFetch } from "../../../shared/hooks/useFetch";
import { useAppConfig } from "../../../shared/hooks/useAppConfig";
import { useCreateCase } from "../../../shared/hooks/useCreateCase";
import { formatDateTime, greetingByHour } from "../utils/dashboardHelpers";
import { statusLabel } from "../../../shared/utils/statusLabel";
import UpcomingCourtItem from "../components/UpcomingCourtItem";
import Panel, { EmptyState } from "../components/Panel";
import { Badge, Button, Card, Page, PageError, PageLoading, HeroBand, GradientName, CASE_TONE } from "../../../ui";

const STEPS = [
  { icon: UserPlus, label: "Daftar dan ajukan" },
  { icon: FileCheck2, label: "Verifikasi berkas" },
  { icon: Scale, label: "Proses penyelesaian" },
  { icon: BadgeCheck, label: "Putusan dan selesai" },
];

const pad2 = (n) => String(n).padStart(2, "0");
const toDateStr = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

// Rentang 1 tahun ke belakang cukup; recentCases dan upcomingCourts nggak difilter tanggal, jadi cuma mempengaruhi totalCases
const getYearRange = () => {
  const to = new Date();
  const from = new Date();
  from.setFullYear(from.getFullYear() - 1);
  return { from: toDateStr(from), to: toDateStr(to) };
};

const ConsumerDashboard = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { config } = useAppConfig();
  const { askCreate, createModal } = useCreateCase();
  const hasContact = config?.contact_phone || config?.contact_email || config?.contact_hours;
  const range = getYearRange();

  const { data: summary, loading: summaryLoading, error } = useFetch(
    () => api.getSummary(range.from, range.to).then((res) => res?.data || null),
    [range.from, range.to],
    { errorPrefix: "Gagal memuat ringkasan" }
  );

  if (authLoading || (summaryLoading && !summary)) return <PageLoading text="Memuat ringkasan..." />;
  if (error) return <PageError message={error} />;

  const totalCases = summary?.totalCases ?? 0;
  const todayLabel = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const upcomingCourts = summary?.upcomingCourts || [];

  return (
    <Page>
      <HeroBand>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-faint">{todayLabel}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            {greetingByHour()}, <GradientName>{user?.name || "Pengguna"}</GradientName>
          </h1>
          <p className="mt-1 text-sm text-muted">Pantau status pengaduan Anda di sini.</p>
        </div>
        <Button variant="primary" icon={PlusCircle} onClick={askCreate} data-tour="create-case">
          Ajukan pengaduan baru
        </Button>
      </div>
      </HeroBand>

      {totalCases === 0 ? (
        <Card className="flex flex-col items-center p-10 text-center" data-tour="no-cases">
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
            <FileText size={26} />
          </span>
          <h3 className="text-lg font-semibold text-ink">Anda belum memiliki pengaduan</h3>
          <p className="mt-1.5 max-w-sm text-sm text-muted">Ajukan pengaduan pertama Anda kalau merasa dirugikan oleh pelaku usaha atas barang atau jasa yang dibeli.</p>
          <Button className="mt-6" variant="primary" iconRight={ArrowRight} onClick={askCreate}>
            Ajukan pengaduan sekarang
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel
            data-tour="my-cases"
            icon={FileText}
            title="Pengaduan Anda"
            subtitle={`Pengaduan yang paling baru · ${totalCases} pengaduan`}
            action={
              <Button size="xs" variant="ghost" iconRight={ArrowRight} onClick={() => navigate("/cases")}>
                Lihat semua
              </Button>
            }
          >
            {!summary?.recentCases || summary.recentCases.length === 0 ? (
              <EmptyState icon={AlertCircle} text="Belum ada pengaduan." />
            ) : (
              <div className="-mt-1 divide-y divide-line">
                {summary.recentCases.slice(0, 3).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => navigate(`/cases/${c.id}/view`)}
                    className="flex w-full items-center justify-between gap-3 px-1 py-3 text-left transition first:pt-1 hover:bg-subtle/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{c.case_number || "Belum terdaftar"}</p>
                      <p className="truncate text-xs text-muted">{formatDateTime(c.created_at)}</p>
                    </div>
                    <Badge tone={CASE_TONE[c.status]}>{statusLabel(c.status)}</Badge>
                  </button>
                ))}
              </div>
            )}
          </Panel>

          <Panel icon={Gavel} title="Persidangan terdekat" subtitle="Sidang yang akan datang">
            {upcomingCourts.length === 0 ? (
              <EmptyState icon={AlertCircle} text="Belum ada sidang terjadwal." />
            ) : (
              <div className="space-y-1.5">
                {upcomingCourts.slice(0, 3).map((court) => (
                  <UpcomingCourtItem key={court.id} court={court} showReporter={false} onClick={() => navigate(`/cases/${court.case_id}/view`)} />
                ))}
              </div>
            )}
          </Panel>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel
          data-tour="how-it-works"
          icon={Scale}
          title="Cara kerja singkat"
          subtitle="Empat langkah penyelesaian sengketa"
          className="lg:col-span-2"
          action={
            <Button size="xs" variant="ghost" iconRight={ArrowRight} to="/cara-kerja">
              Selengkapnya
            </Button>
          }
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {STEPS.map(({ icon: Icon, label }, i) => (
              <div key={label} className="flex flex-col items-center rounded-card bg-subtle/70 px-2 py-4 text-center">
                <div className="relative mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-surface text-accent shadow-card">
                  <Icon size={19} />
                  <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-on-accent">{i + 1}</span>
                </div>
                <p className="text-xs font-medium text-ink">{label}</p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel icon={HelpCircle} title="Butuh bantuan?" subtitle="Hubungi kantor BPSK">
          {hasContact ? (
            <ul className="space-y-3">
              {config.contact_phone && (
                <li>
                  <a href={`tel:${config.contact_phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-3 text-sm text-ink transition hover:text-accent-ink">
                    <Phone size={15} className="shrink-0 text-faint" /> {config.contact_phone}
                  </a>
                </li>
              )}
              {config.contact_email && (
                <li>
                  <a href={`mailto:${config.contact_email}`} className="flex items-center gap-3 text-sm text-ink transition hover:text-accent-ink">
                    <Mail size={15} className="shrink-0 text-faint" /> {config.contact_email}
                  </a>
                </li>
              )}
              {config.contact_hours && (
                <li className="flex items-center gap-3 text-sm text-ink">
                  <Clock size={15} className="shrink-0 text-faint" /> {config.contact_hours}
                </li>
              )}
            </ul>
          ) : (
            <p className="text-sm text-muted">Ada pertanyaan soal pengaduan Anda? Gunakan asisten chat di pojok kanan bawah.</p>
          )}
        </Panel>
      </div>
      {createModal}
    </Page>
  );
};

export default ConsumerDashboard;
