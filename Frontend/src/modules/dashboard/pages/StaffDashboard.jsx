import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, ReferenceLine } from "recharts";
import {
  Briefcase,
  Send,
  CheckCircle2,
  PlayCircle,
  Gavel,
  MapPin,
  Clock,
  ArrowRight,
  AlertCircle,
  Banknote,
  TrendingUp,
  BadgeCheck,
  BarChart3,
  FileText,
  Plus,
} from "lucide-react";
import * as api from "../api";
import { useAuth } from "../../../shared/hooks/useAuth";
import { useFetch } from "../../../shared/hooks/useFetch";
import { useIsDarkMode } from "../../../shared/hooks/useIsDarkMode";
import { useCreateCase } from "../../../shared/hooks/useCreateCase";
import { STATUS_BAR, formatDateTime, greetingByHour } from "../utils/dashboardHelpers";
import { statusLabel } from "../../../shared/utils/statusLabel";
import UpcomingCourtItem from "../components/UpcomingCourtItem";
import Panel, { EmptyState } from "../components/Panel";
import { Badge, Button, Card, Page, PageError, PageLoading, Segmented, Avatar, HeroBand, GradientName, cn, CASE_TONE } from "../../../ui";

// Cadangan bila koneksi real-time terputus.
const FALLBACK_REFRESH_MS = 60000;

const PERIODS = [
  { value: "today", label: "Hari ini" },
  { value: "week", label: "Minggu ini" },
  { value: "month", label: "Bulan ini" },
  { value: "year", label: "Tahun ini" },
  { value: "custom", label: "Kustom" },
];

// Tiga metrik grafik tren harian. Kuncinya harus sama dengan field di summary.dailyIntake (lihat fillDailySeries di backend).
const TREND_METRICS = [
  { value: "submitted", label: "Aduan masuk" },
  { value: "completed", label: "Selesai" },
  { value: "lossAmount", label: "Kerugian" },
];

const STATUSES = ["Submitted", "Approved", "In Progress", "Completed", "Withdrawn", "Rejected"];

const PIE_COLORS = ["#3b82f6", "#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#64748b"];
const PIE_COLORS_DARK = ["#6b94f5", "#93b4ff", "#34be8c", "#fbbf24", "#f87171", "#a78bfa", "#22d3ee", "#94a3b8"];

// Warna garis grafik tren per metrik (terang / gelap).
const TREND_COLORS = {
  submitted: { light: "#2b57d4", dark: "#6b94f5" },
  completed: { light: "#12805c", dark: "#34be8c" },
  lossAmount: { light: "#d92d20", dark: "#f87171" },
};

const STAT_ICON_TONE = {
  neutral: "bg-subtle text-muted",
  accent: "bg-accent-soft text-accent-ink",
  ok: "bg-ok-soft text-ok-ink",
  warn: "bg-warn-soft text-warn-ink",
  bad: "bg-bad-soft text-bad-ink",
};

const pad2 = (n) => String(n).padStart(2, "0");
const toDateStr = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const todayStr = toDateStr(new Date());

const getPeriodRange = (period, customFrom, customTo) => {
  const now = new Date();
  if (period === "today") return { from: todayStr, to: todayStr };
  if (period === "week") {
    const day = now.getDay();
    const diffToMonday = day === 0 ? 6 : day - 1;
    const monday = new Date(now);
    monday.setDate(now.getDate() - diffToMonday);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    return { from: toDateStr(monday), to: toDateStr(sunday) };
  }
  if (period === "year") return { from: `${now.getFullYear()}-01-01`, to: `${now.getFullYear()}-12-31` };
  if (period === "custom") return { from: customFrom, to: customTo };
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return { from: toDateStr(first), to: toDateStr(last) };
};

const formatShortDay = (dateStr) => new Date(`${dateStr}T00:00:00`).toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
const formatFullDay = (dateStr) => new Date(`${dateStr}T00:00:00`).toLocaleDateString("id-ID", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });

const formatRangeLabel = (from, to) => {
  if (!from || !to) return "";
  if (from === to) return formatShortDay(from) + ` ${new Date(`${from}T00:00:00`).getFullYear()}`;
  const f = new Date(`${from}T00:00:00`);
  const t = new Date(`${to}T00:00:00`);
  const sameYear = f.getFullYear() === t.getFullYear();
  const left = f.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: sameYear ? undefined : "numeric" });
  const right = t.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
  return `${left} - ${right}`;
};

const formatRupiahCompact = (n) => {
  const amount = Number(n) || 0;
  if (amount >= 1_000_000_000) return `Rp${(amount / 1_000_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} M`;
  if (amount >= 1_000_000) return `Rp${(amount / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} Jt`;
  if (amount >= 1_000) return `Rp${(amount / 1_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} Rb`;
  return `Rp${amount.toLocaleString("id-ID")}`;
};

const formatRupiahFull = (n) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(n) || 0);

// Layar sempit (ponsel): dipakai untuk menjarangkan label sumbu grafik.
const useIsNarrow = (breakpoint = 640) => {
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.innerWidth < breakpoint);
  useEffect(() => {
    const onResize = () => setNarrow(window.innerWidth < breakpoint);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [breakpoint]);
  return narrow;
};

const StatTile = ({ icon: Icon, label, hint, value, tone = "neutral", onClick, title, small }) => (
  <button
    type="button"
    onClick={onClick}
    title={title}
    className="group rounded-card border border-line bg-surface p-4 text-left shadow-card transition hover:border-line-strong hover:shadow-pop"
  >
    <div className="flex items-start justify-between gap-2">
      <p className="text-[13px] font-medium text-muted">{label}</p>
      <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-control", STAT_ICON_TONE[tone])}>
        <Icon size={16} />
      </span>
    </div>
    <p className={cn("mt-2 truncate font-semibold tracking-tight text-ink", small ? "text-2xl" : "text-3xl")}>{value}</p>
    {hint && <p className="mt-0.5 truncate text-xs text-faint">{hint}</p>}
  </button>
);

const ChartTooltip = ({ active, label, children }) =>
  active ? (
    <div className="rounded-control border border-line bg-surface px-3 py-2 shadow-pop">
      <p className="mb-0.5 text-[11px] text-muted">{label}</p>
      {children}
    </div>
  ) : null;

const DailyTooltip = ({ active, payload, label, unitLabel, formatValue }) => {
  if (!active || !payload?.length) return null;
  const value = payload[0].value;
  return (
    <ChartTooltip active label={formatFullDay(label)}>
      <p className="text-sm font-semibold text-ink">
        {formatValue ? formatValue(value) : value} <span className="font-normal text-muted">{unitLabel}</span>
      </p>
    </ChartTooltip>
  );
};

const PieTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const { city_name, total } = payload[0].payload;
  return (
    <ChartTooltip active label={city_name}>
      <p className="text-sm font-semibold text-ink">{total} pengaduan</p>
    </ChartTooltip>
  );
};

const StaffDashboard = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const isDark = useIsDarkMode();

  const [period, setPeriod] = useState("month");
  const [customFrom, setCustomFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 29);
    return toDateStr(d);
  });
  const [customTo, setCustomTo] = useState(todayStr);
  const [trendMetric, setTrendMetric] = useState("submitted");
  const isNarrow = useIsNarrow();
  const { askCreate, createModal } = useCreateCase();
  const [workAreaFilter, setWorkAreaFilter] = useState(""); // kosong = semua wilayah kerja milik pengguna

  const range = getPeriodRange(period, customFrom, customTo);

  const { data: summary, loading: summaryLoading, error, refreshSilently } = useFetch(
    () => api.getSummary(range.from, range.to, workAreaFilter).then((res) => res?.data || null),
    [range.from, range.to, workAreaFilter],
    { errorPrefix: "Gagal memuat ringkasan dashboard" }
  );

  // Server mengirim sinyal lewat SSE setiap data pengaduan atau sidang berubah, lalu data diambil ulang di belakang layar.
  useEffect(() => {
    let timer;
    const perbarui = () => {
      clearTimeout(timer);
      timer = setTimeout(refreshSilently, 300); // beberapa perubahan beruntun cukup diambil sekali
    };
    const stream = api.openDashboardStream();
    stream.addEventListener("changed", perbarui);
    stream.addEventListener("open", perbarui); // menyusul perubahan yang terlewat saat koneksi putus
    const id = setInterval(perbarui, FALLBACK_REFRESH_MS);
    return () => {
      stream.close();
      clearInterval(id);
      clearTimeout(timer);
    };
  }, [refreshSilently]);

  const isInitialLoading = authLoading || (summaryLoading && !summary);
  if (isInitialLoading) return <PageLoading text="Memuat ringkasan dashboard..." />;
  if (error) return <PageError message={error} />;

  // Draf tidak ditampilkan pada sebaran status: belum menjadi aduan yang diajukan.
  const maxStatusCount = Math.max(1, ...STATUSES.map((s) => summary?.casesByStatus?.[s] || 0));
  const totalForPct = STATUSES.reduce((sum, s) => sum + (summary?.casesByStatus?.[s] || 0), 0);
  const dailyIntake = summary?.dailyIntake || [];
  const casesByCity = summary?.casesByCity || [];
  const isRefetching = summaryLoading && !!summary;

  const seriesColor = isDark ? TREND_COLORS[trendMetric].dark : TREND_COLORS[trendMetric].light;
  const chart = isDark ? { grid: "#243049", muted: "#7c8ba5", surface: "#111827" } : { grid: "#e5e7eb", muted: "#9ca3af", surface: "#ffffff" };
  const pieColors = isDark ? PIE_COLORS_DARK : PIE_COLORS;
  const tickInterval = Math.max(0, Math.ceil(dailyIntake.length / (isNarrow ? 4 : 8)) - 1);

  // Judul, satuan tooltip, dan total di pojok grafik tren berbeda tergantung metrik yang dipilih.
  const trendConfig = {
    submitted: {
      title: "Tren aduan masuk harian",
      unitLabel: "aduan masuk",
      total: `Total ${summary?.totalCases ?? 0} aduan`,
      formatValue: undefined,
      emptyText: (v) => `${v} aduan masuk pada ${formatRangeLabel(range.from, range.to)}`,
    },
    completed: {
      title: "Tren pengaduan selesai harian",
      unitLabel: "pengaduan selesai",
      total: `Total ${summary?.casesByStatus?.Completed ?? 0} pengaduan selesai`,
      formatValue: undefined,
      emptyText: (v) => `${v} pengaduan selesai pada ${formatRangeLabel(range.from, range.to)}`,
    },
    lossAmount: {
      title: "Tren kerugian harian",
      unitLabel: "kerugian",
      total: `Total ${formatRupiahCompact(summary?.totalLossAmount)}`,
      formatValue: formatRupiahCompact,
      emptyText: (v) => `Kerugian ${formatRupiahFull(v)} pada ${formatRangeLabel(range.from, range.to)}`,
    },
  }[trendMetric];

  // Ringkasan angka di atas grafik: total, rata-rata per hari, dan hari puncak.
  const trendValues = dailyIntake.map((d) => Number(d[trendMetric]) || 0);
  const trendSum = trendValues.reduce((a, b) => a + b, 0);
  const trendAvg = trendValues.length ? trendSum / trendValues.length : 0;
  const trendMax = trendValues.length ? Math.max(...trendValues) : 0;
  const trendPeak = trendMax > 0 ? dailyIntake[trendValues.indexOf(trendMax)] : null;
  const fmtTrend = (v) => (trendConfig.formatValue ? trendConfig.formatValue(v) : Number.isInteger(v) ? v : v.toFixed(1));

  const actionNeeded = summary?.actionNeeded || {};
  const upcomingCourts = summary?.upcomingCourts || [];
  const todayLabel = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const userWorkAreas = (user?.work_areas || []).map((r) => ({ id: r.work_area_id, name: r.work_area_name || r.name })).filter((r) => r.id && r.name);

  const attention = [
    { key: "submitted", count: actionNeeded.submitted ?? 0, label: "aduan menunggu verifikasi", to: "/cases?status=Submitted" },
    { key: "approved", count: actionNeeded.approved ?? 0, label: "pengaduan siap dijadwalkan sidang", to: "/courts" },
    { key: "inProgress", count: actionNeeded.inProgress ?? 0, label: "pengaduan sedang berjalan", to: "/cases?status=In%20Progress" },
  ].filter((a) => a.count > 0);
  if (upcomingCourts.length > 0) attention.push({ key: "courts", count: upcomingCourts.length, label: "sidang akan datang", to: "/courts" });

  return (
    <Page>
      <HeroBand>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-faint">{todayLabel}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            {greetingByHour()}, <GradientName>{user?.name || "Pengguna"}</GradientName>
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
            Ringkasan penanganan pengaduan sengketa konsumen
            {userWorkAreas.length === 1 && <Badge tone="accent">{userWorkAreas[0].name}</Badge>}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3" data-tour="period">
          {/* Filter wilayah kerja: hanya muncul bila pengguna punya akses ke lebih dari satu WKP */}
          {userWorkAreas.length > 1 && (
            <Segmented
              size="sm"
              value={workAreaFilter}
              onChange={setWorkAreaFilter}
              options={[{ value: "", label: "Semua WKP" }, ...userWorkAreas.map((r) => ({ value: r.id, label: r.name }))]}
            />
          )}
          <Segmented size="sm" value={period} onChange={setPeriod} options={PERIODS} />
        </div>
      </div>
      </HeroBand>

      {period === "custom" && (
        <Card className="flex flex-wrap items-center gap-2 p-3">
          <input
            type="date"
            value={customFrom}
            max={customTo}
            onChange={(e) => setCustomFrom(e.target.value)}
            className="h-9 rounded-control border border-line-strong bg-surface px-2.5 text-xs text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
          />
          <span className="text-xs text-faint">s/d</span>
          <input
            type="date"
            value={customTo}
            min={customFrom}
            max={todayStr}
            onChange={(e) => setCustomTo(e.target.value)}
            className="h-9 rounded-control border border-line-strong bg-surface px-2.5 text-xs text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
          />
          <span className="ml-auto text-xs font-medium text-muted">{formatRangeLabel(range.from, range.to)}</span>
        </Card>
      )}

      <div className={cn("space-y-6 transition-opacity duration-200", isRefetching ? "pointer-events-none opacity-50" : "opacity-100")}>
        <Card className="flex flex-wrap items-center gap-x-6 gap-y-3 p-4" data-tour="attention">
          <div className="flex items-center gap-3">
            <span className={cn("flex h-9 w-9 items-center justify-center rounded-full", attention.length > 0 ? "bg-warn-soft text-warn-ink" : "bg-ok-soft text-ok-ink")}>
              {attention.length > 0 ? <AlertCircle size={18} /> : <BadgeCheck size={18} />}
            </span>
            <div>
              <p className="text-sm font-semibold text-ink">{attention.length > 0 ? "Perlu perhatian Anda" : "Semua sudah tertangani"}</p>
              <p className="text-xs text-muted">{attention.length > 0 ? "Klik untuk langsung menuju daftar terkait." : "Tidak ada aduan atau sidang yang menunggu tindakan."}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
            {attention.map((a) => (
              <button
                key={a.key}
                type="button"
                onClick={() => navigate(a.to)}
                className="inline-flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-3 text-sm transition hover:border-line-strong hover:bg-subtle"
              >
                <span className="flex h-6 min-w-[1.5rem] items-center justify-center rounded-full bg-accent-soft px-1.5 text-xs font-semibold text-accent-ink">{a.count}</span>
                <span className="text-ink">{a.label}</span>
                <ArrowRight size={14} className="text-faint" />
              </button>
            ))}
          </div>
        </Card>

        <HeroBand icon={Briefcase} side="left" dots={false} compact>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6" data-tour="stats">
          <StatTile icon={Briefcase} label="Total aduan masuk" hint="Pada periode ini" value={summary?.totalCases ?? 0} onClick={() => navigate("/cases")} />
          <StatTile icon={Send} tone="accent" label="Menunggu verifikasi" hint="Perlu ditinjau" value={summary?.actionNeeded?.submitted ?? 0} onClick={() => navigate("/cases?status=Submitted")} />
          <StatTile icon={CheckCircle2} tone="ok" label="Siap diproses" hint="Belum bersidang" value={summary?.actionNeeded?.approved ?? 0} onClick={() => navigate("/cases?status=Approved")} />
          <StatTile icon={PlayCircle} tone="warn" label="Diproses" hint="Sidang berjalan" value={summary?.actionNeeded?.inProgress ?? 0} onClick={() => navigate("/cases?status=In%20Progress")} />
          <StatTile icon={BadgeCheck} tone="ok" label="Pengaduan selesai" hint="Sudah diputus" value={summary?.casesByStatus?.Completed ?? 0} onClick={() => navigate("/cases?status=Completed")} />
          <StatTile
            icon={Banknote}
            tone="bad"
            small
            label="Total kerugian"
            hint="Nilai dilaporkan"
            value={formatRupiahCompact(summary?.totalLossAmount)}
            title={formatRupiahFull(summary?.totalLossAmount)}
            onClick={() => navigate("/cases")}
          />
        </div>
        </HeroBand>

        <Card className="p-5" data-tour="trend">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-control bg-accent-soft text-accent-ink">
                <TrendingUp size={16} />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-ink">{trendConfig.title}</h3>
                <p className="text-xs text-muted">{trendConfig.total}</p>
              </div>
            </div>
            <Segmented size="sm" value={trendMetric} onChange={setTrendMetric} options={TREND_METRICS} />
          </div>

          {dailyIntake.length > 1 && (
            <div className="mb-3 mt-4 grid grid-cols-3 gap-2 sm:gap-3">
              {[
                { label: "Total", value: fmtTrend(trendSum) },
                { label: "Rata-rata", value: fmtTrend(trendAvg) },
                { label: "Tertinggi", value: trendPeak ? fmtTrend(trendMax) : "-", sub: trendPeak ? formatShortDay(trendPeak.date) : "" },
              ].map((it) => (
                <div key={it.label} className="min-w-0 rounded-control bg-subtle/70 px-3 py-2" style={{ borderLeft: `3px solid ${seriesColor}` }}>
                  <p className="truncate text-[11px] font-medium text-muted">{it.label}</p>
                  <p className="truncate text-base font-semibold leading-tight text-ink sm:text-lg">
                    {it.value}
                    {it.sub && <span className="ml-1.5 hidden text-xs font-normal text-faint sm:inline">{it.sub}</span>}
                  </p>
                </div>
              ))}
            </div>
          )}

          {dailyIntake.length <= 1 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <span className="text-4xl font-semibold text-ink">
                {trendConfig.formatValue ? trendConfig.formatValue(dailyIntake[0]?.[trendMetric] ?? 0) : dailyIntake[0]?.[trendMetric] ?? 0}
              </span>
              <p className="mt-2 text-sm text-muted">{trendConfig.emptyText(dailyIntake[0]?.[trendMetric] ?? 0)}</p>
              <p className="mt-1 text-xs text-faint">Pilih rentang periode lebih dari 1 hari untuk melihat tren grafik.</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={dailyIntake} margin={{ top: 8, right: 8, left: trendMetric === "lossAmount" ? 8 : -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="dailyIntakeFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={seriesColor} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={seriesColor} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke={chart.grid} strokeDasharray="4 4" />
                <XAxis dataKey="date" tickFormatter={formatShortDay} tick={{ fill: chart.muted, fontSize: 11 }} axisLine={{ stroke: chart.grid }} tickLine={false} interval={tickInterval} />
                <YAxis allowDecimals={false} tick={{ fill: chart.muted, fontSize: 11 }} axisLine={false} tickLine={false} width={trendMetric === "lossAmount" ? 64 : 28} tickFormatter={trendConfig.formatValue} />
                <Tooltip cursor={{ stroke: chart.grid, strokeWidth: 1 }} content={<DailyTooltip unitLabel={trendConfig.unitLabel} formatValue={trendConfig.formatValue} />} />
                {trendAvg > 0 && (
                  <ReferenceLine
                    y={trendAvg}
                    stroke={seriesColor}
                    strokeOpacity={0.45}
                    strokeDasharray="5 5"
                    label={isNarrow ? undefined : { value: "rata-rata", position: "insideTopRight", fill: seriesColor, fontSize: 10, opacity: 0.8 }}
                  />
                )}
                <Area type="monotone" dataKey={trendMetric} stroke={seriesColor} strokeWidth={2.5} fill="url(#dailyIntakeFill)" dot={false} activeDot={{ r: 5, fill: seriesColor, stroke: chart.surface, strokeWidth: 2 }} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </Card>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel icon={BarChart3} title="Sebaran status pengaduan" subtitle={`${totalForPct} aduan pada periode ini`}>
            <div className="mb-4 flex h-2.5 w-full overflow-hidden rounded-full bg-subtle">
              {STATUSES.map((status) => {
                const count = summary?.casesByStatus?.[status] || 0;
                if (count === 0) return null;
                return <div key={status} className={STATUS_BAR[status]} style={{ width: `${(count / totalForPct) * 100}%` }} title={`${statusLabel(status)}: ${count}`} />;
              })}
            </div>
            <div className="space-y-1">
              {STATUSES.map((status) => {
                const count = summary?.casesByStatus?.[status] || 0;
                const pct = totalForPct > 0 ? Math.round((count / totalForPct) * 100) : 0;
                return (
                  <div key={status} className="flex items-center gap-3 rounded-control px-1 py-1 transition hover:bg-subtle/60">
                    <span className="w-24 shrink-0">
                      <Badge tone={CASE_TONE[status]} className="w-full justify-center">
                        {statusLabel(status)}
                      </Badge>
                    </span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-subtle">
                      <div className={cn("h-full rounded-full", STATUS_BAR[status])} style={{ width: `${count > 0 ? Math.max(Math.round((count / maxStatusCount) * 100), 4) : 0}%` }} />
                    </div>
                    <span className="w-7 text-right text-sm font-semibold text-ink">{count}</span>
                    <span className="hidden w-10 text-right text-xs text-faint sm:block">{pct}%</span>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel icon={Clock} title="Pengaduan terbaru" subtitle="Aduan yang paling baru masuk">
            {!summary?.recentCases || summary.recentCases.length === 0 ? (
              <EmptyState icon={AlertCircle} text="Belum ada pengaduan." />
            ) : (
              <div className="space-y-1.5">
                {summary.recentCases.slice(0, 3).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => navigate(`/cases/${c.id}/view`)}
                    className="flex w-full items-center gap-3 rounded-control border border-line px-3 py-2 text-left transition hover:border-line-strong hover:bg-subtle/60"
                  >
                    <Avatar name={c.reporter_name || "?"} size={34} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{c.case_number || "Belum terdaftar"}</p>
                      <p className="truncate text-xs text-muted">
                        {c.reporter_name || "Tanpa nama"}
                        {c.work_area_name ? ` · ${c.work_area_name}` : ""} &middot; {formatDateTime(c.created_at)}
                      </p>
                    </div>
                    <Badge tone={CASE_TONE[c.status]}>{statusLabel(c.status)}</Badge>
                  </button>
                ))}
              </div>
            )}
            <div className="mt-auto pt-4">
              <Button block iconRight={ArrowRight} onClick={() => navigate("/cases")}>
                Lihat semua pengaduan
              </Button>
            </div>
          </Panel>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel icon={MapPin} title="Pengaduan per wilayah" subtitle="Berdasarkan kabupaten/kota pelapor">
            {(() => {
              const cityData = casesByCity.filter((t) => t.total > 0);
              if (cityData.length === 0) return <EmptyState icon={AlertCircle} text="Belum ada data wilayah." />;
              const cityTotal = cityData.reduce((sum, t) => sum + t.total, 0);
              return (
                <div className="flex flex-col items-center gap-6 sm:flex-row">
                  <div className="relative h-40 w-40 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={cityData} dataKey="total" nameKey="city_name" cx="50%" cy="50%" innerRadius={50} outerRadius={76} strokeWidth={0} paddingAngle={cityData.length > 1 ? 3 : 0} cornerRadius={5}>
                          {cityData.map((t, i) => (
                            <Cell key={t.id} fill={pieColors[i % pieColors.length]} />
                          ))}
                        </Pie>
                        <Tooltip content={<PieTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-semibold text-ink">{cityTotal}</span>
                      <span className="text-xs text-muted">aduan</span>
                    </div>
                  </div>

                  <div className="w-full space-y-2.5">
                    {cityData.map((t, i) => {
                      const pct = Math.round((t.total / cityTotal) * 100);
                      const color = pieColors[i % pieColors.length];
                      return (
                        <div key={t.id} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-3 text-sm">
                            <span className="flex min-w-0 items-center gap-2">
                              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                              <span className="truncate font-medium text-ink">{t.city_name}</span>
                            </span>
                            <span className="shrink-0 text-muted">
                              <strong className="text-ink">{t.total}</strong> · {pct}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                            <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </Panel>

          <Panel icon={Gavel} title="Persidangan terdekat" subtitle="Sidang yang akan datang">
            {upcomingCourts.length === 0 ? (
              <EmptyState icon={AlertCircle} text="Belum ada sidang terjadwal." />
            ) : (
              <div className="space-y-1.5">
                {upcomingCourts.slice(0, 3).map((court) => (
                  <UpcomingCourtItem key={court.id} court={court} showReporter onClick={() => navigate(`/cases/${court.case_id}/view`)} />
                ))}
              </div>
            )}
            <div className="mt-auto pt-4">
              <Button block iconRight={ArrowRight} onClick={() => navigate("/courts")}>
                Lihat semua persidangan
              </Button>
            </div>
          </Panel>
        </div>

        {/* Pengaduan saya: pengaduan yang dibuat petugas sendiri, dipisah dari aduan masyarakat di atas */}
        {summary?.myCases && (
          <Panel
            icon={FileText}
            title="Pengaduan saya"
            subtitle={`Pengaduan yang Anda ajukan sendiri${summary.myCases.total > 0 ? ` · ${summary.myCases.total} pengaduan` : ""}`}
            action={
              <Button variant="primary" size="sm" icon={Plus} onClick={askCreate} aria-label="Ajukan pengaduan">
                <span className="hidden sm:inline">Ajukan pengaduan</span>
              </Button>
            }
          >
            {summary.myCases.recent.length === 0 ? (
              <div className="rounded-card border border-dashed border-line-strong py-6 text-center text-sm text-muted">Anda belum mengajukan pengaduan.</div>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {summary.myCases.recent.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => navigate(`/cases/${c.id}/view`)}
                    className="rounded-card border border-line p-3.5 text-left transition hover:border-line-strong hover:bg-subtle/60"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-control bg-subtle text-muted">
                        <FileText size={15} />
                      </span>
                      <Badge tone={CASE_TONE[c.status]}>{statusLabel(c.status)}</Badge>
                    </div>
                    <p className="mt-3 truncate text-sm font-medium text-ink">{c.case_number || "Belum terdaftar"}</p>
                    <p className="truncate text-xs text-muted">
                      {c.city_name ? `${c.city_name} · ` : ""}
                      {formatDateTime(c.created_at)}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </Panel>
        )}
      </div>
      {createModal}
    </Page>
  );
};

export default StaffDashboard;
