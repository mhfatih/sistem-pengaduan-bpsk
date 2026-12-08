// Majelis dikirim sebagai daftar id petugas; tiga kolom pertama mewakili unsur pemerintah, konsumen, pelaku usaha (UU 8/1999 Pasal 54 ayat 2)

export const MEMBER_ROLES = ["Unsur Pemerintah", "Unsur Konsumen", "Unsur Pelaku Usaha"];

// Ketua majelis berasal dari unsur pemerintah (Kepmenperindag 350/MPP/Kep/12/2001), yaitu anggota pertama.
export const memberLabel = (index) => {
  if (index === 0) return "Ketua Majelis (Unsur Pemerintah)";
  if (index < 3) return `Anggota ${index + 1} (${MEMBER_ROLES[index]})`;
  return `Anggota ${index + 1}`;
};

// Daftar id petugas dari server (urutan: ketua, unsur konsumen, unsur pelaku usaha, lalu anggota tambahan) menjadi isian form.
export const parseMembers = (ids) => {
  const saved = Array.isArray(ids) ? [...ids] : [];
  return [...saved, ...Array(Math.max(0, 3 - saved.length)).fill("")];
};

export const joinMembers = (members) => members.filter(Boolean);

// Kosong diperbolehkan; jika diisi, jumlahnya harus ganjil dan minimal 3 orang.
export const validateMembers = (members) => {
  const count = members.filter(Boolean).length;
  if (count > 0 && (count < 3 || count % 2 === 0)) return "Jumlah anggota majelis harus ganjil dan minimal 3 orang";
  return null;
};

// Petugas yang sudah ditugaskan tetapi kini nonaktif tetap ditampilkan agar pilihan sidang yang tersimpan tidak hilang.
export const mergeOfficerOptions = (options, assigned = []) => [
  ...options,
  ...assigned.filter((o) => !options.some((x) => x.id === o.id)).map((o) => ({ id: o.id, name: `${o.name} (nonaktif)`, role: o.role })),
];
