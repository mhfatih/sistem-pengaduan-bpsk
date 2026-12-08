// Hitungan hari kerja (Senin-Jumat) untuk batas waktu persidangan menurut Kepmenperindag 350/MPP/Kep/12/2001:
// sidang pertama paling lambat hari kerja ke-7 (Pasal 26 ayat 3), sidang ke-II paling lambat 5 hari kerja setelah sidang I (Pasal 36 ayat 2) dan penyelesaian sengketa paling lambat
// 21 hari kerja sejak gugatan diterima (Pasal 38). Hari libur nasional tidak diperhitungkan.

export const SECOND_HEARING_WORKING_DAYS = 5;
export const FIRST_HEARING_WORKING_DAYS = 7;
export const SETTLEMENT_WORKING_DAYS = 21;

const parseDay = (value) => {
  const [y, m, d] = String(value).slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};

const startOfToday = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

const isWeekend = (date) => date.getDay() === 0 || date.getDay() === 6;

export const toDayString = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

// Tanggal setelah `count` hari kerja dari `from` (objek Date atau teks tanggal).
export const addWorkingDays = (from, count) => {
  const date = from instanceof Date ? new Date(from.getFullYear(), from.getMonth(), from.getDate()) : parseDay(from);
  let left = count;
  while (left > 0) {
    date.setDate(date.getDate() + 1);
    if (!isWeekend(date)) left -= 1;
  }
  return date;
};

// Selisih hari kerja dari hari ini sampai `to` (positif = masih tersisa, negatif = sudah lewat).
export const workingDaysUntil = (to) => {
  const target = to instanceof Date ? new Date(to.getFullYear(), to.getMonth(), to.getDate()) : parseDay(to);
  const today = startOfToday();
  if (target.getTime() === today.getTime()) return 0;
  const step = target > today ? 1 : -1;
  const cursor = new Date(today);
  let count = 0;
  while (cursor.getTime() !== target.getTime()) {
    cursor.setDate(cursor.getDate() + step);
    if (!isWeekend(cursor)) count += step;
  }
  return count;
};
