import * as repo from "../repository/repository.js";
import { getUserWorkAreaIds } from "../../../utils/access.util.js";

const ALL_STATUSES = ["Draft", "Submitted", "Approved", "Rejected", "In Progress", "Completed", "Withdrawn"];
const toDateStr = (d) => d.toISOString().slice(0, 10);

// Default periode kalau frontend gak ngirim from/to: bulan berjalan.
const defaultRange = () => {
  const now = new Date();
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
  return { from: toDateStr(from), to: toDateStr(to) };
};

// Chart harian butuh titik kontinu: hari tanpa aduan tetap muncul dengan nilai 0. Tiga metrik digabung per hari
const fillDailySeries = (submittedRows, completedRows, lossRows, dateFrom, dateTo) => {
  const submittedByDay = new Map(submittedRows.map((r) => [r.day, Number(r.total)]));
  const completedByDay = new Map(completedRows.map((r) => [r.day, Number(r.total)]));
  const lossByDay = new Map(lossRows.map((r) => [r.day, Number(r.total)]));
  const series = [];
  const cursor = new Date(`${dateFrom}T00:00:00Z`);
  const end = new Date(`${dateTo}T00:00:00Z`);

  while (cursor <= end) {
    const day = toDateStr(cursor);
    series.push({
      date: day,
      submitted: submittedByDay.get(day) || 0,
      completed: completedByDay.get(day) || 0,
      lossAmount: lossByDay.get(day) || 0,
    });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return series;
};

const MAX_RANGE_DAYS = 366;
const isValidDateStr = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

export const getSummary = async (user, range = {}) => {
  const userWorkAreas = getUserWorkAreaIds(user);
  // Filter WKP hanya berlaku untuk wilayah yang memang diakses user; nilai lain diabaikan (tetap semua wilayah miliknya).
  const work_areas = range.work_area_id && userWorkAreas.includes(range.work_area_id) ? repo.scopeToWorkArea(range.work_area_id) : userWorkAreas;
  const fallback = defaultRange();
  let dateFrom = isValidDateStr(range.from) ? range.from : fallback.from;
  let dateTo = isValidDateStr(range.to) ? range.to : fallback.to;

  if (dateFrom > dateTo) [dateFrom, dateTo] = [dateTo, dateFrom];

  const spanDays = Math.round((new Date(`${dateTo}T00:00:00Z`) - new Date(`${dateFrom}T00:00:00Z`)) / 86400000);
  if (spanDays > MAX_RANGE_DAYS) {
    const clampedStart = new Date(`${dateTo}T00:00:00Z`);
    clampedStart.setUTCDate(clampedStart.getUTCDate() - MAX_RANGE_DAYS);
    dateFrom = toDateStr(clampedStart);
  }

  const [statusRows, upcomingCourts, recentCases, casesByCity, totalLossAmount, dailyRows, dailyCompletedRows, dailyLossRows] = await Promise.all([
    repo.countCasesByStatus(user.id, work_areas, dateFrom, dateTo),
    repo.getUpcomingCourts(5, user.id, work_areas),
    repo.getRecentCases(5, user.id, work_areas),
    repo.countCasesByCity(user.id, work_areas, dateFrom, dateTo),
    repo.sumLossAmount(user.id, work_areas, dateFrom, dateTo),
    repo.countCasesByDay(user.id, work_areas, dateFrom, dateTo),
    repo.countCompletedCasesByDay(user.id, work_areas, dateFrom, dateTo),
    repo.sumLossAmountByDay(user.id, work_areas, dateFrom, dateTo),
  ]);

  // Petugas punya bagian "Pengaduan Saya" terpisah dari aduan masyarakat.
  let myCases = null;
  if (userWorkAreas.length > 0) {
    const [ownRows, ownRecent] = await Promise.all([repo.getOwnStats(user.id), repo.getOwnRecentCases(3, user.id)]);
    const byStatus = Object.fromEntries(ownRows.map((r) => [r.status, Number(r.total)]));
    const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
    const completed = byStatus["Completed"] || 0;
    const draft = byStatus["Draft"] || 0;
    const closed = completed + (byStatus["Withdrawn"] || 0) + (byStatus["Rejected"] || 0);
    myCases = { total, draft, active: total - closed - draft, completed, byStatus, recent: ownRecent };
  }

  const casesByStatus = ALL_STATUSES.reduce((acc, status) => {
    acc[status] = 0;
    return acc;
  }, {});
  let totalCases = 0;
  statusRows.forEach((row) => {
    casesByStatus[row.status] = row.total;
    totalCases += row.total;
  });

  return {
    period: { from: dateFrom, to: dateTo },
    totalCases,
    casesByStatus,
    actionNeeded: {
      submitted: casesByStatus["Submitted"],
      approved: casesByStatus["Approved"],
      inProgress: casesByStatus["In Progress"],
    },
    upcomingCourts,
    recentCases,
    casesByCity,
    totalLossAmount,
    myCases,
    dailyIntake: fillDailySeries(dailyRows, dailyCompletedRows, dailyLossRows, dateFrom, dateTo),
  };
};
