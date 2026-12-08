// Hitungan hari kerja (Senin-Jumat) untuk batas waktu persidangan menurut Kepmenperindag 350/MPP/Kep/12/2001:
// sidang ke-II paling lambat 5 hari kerja setelah sidang I (Pasal 36 ayat 2) dan penyelesaian sengketa paling lambat
// 21 hari kerja sejak gugatan diterima (Pasal 38). Hari libur nasional tidak diperhitungkan (tidak ada data libur di sistem).

const parseDay = (value) => {
  const [y, m, d] = String(value).slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};

const formatDay = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const isWeekend = (date) => date.getDay() === 0 || date.getDay() === 6;

// Tanggal (YYYY-MM-DD) setelah `count` hari kerja dari `from`.
export const addWorkingDays = (from, count) => {
  const date = parseDay(from);
  let left = count;
  while (left > 0) {
    date.setDate(date.getDate() + 1);
    if (!isWeekend(date)) left -= 1;
  }
  return formatDay(date);
};
