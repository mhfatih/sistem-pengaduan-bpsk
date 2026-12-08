// Peran petugas sidang. Nilai yang disimpan di database berbahasa Inggris; label ditampilkan dalam Bahasa Indonesia.
export const OFFICER_ROLES = [
  { value: "Government", label: "Unsur Pemerintah" },
  { value: "Consumer", label: "Unsur Konsumen" },
  { value: "Business", label: "Unsur Pelaku Usaha" },
  { value: "Clerk", label: "Panitera" },
];

export const officerRoleLabel = (role) => OFFICER_ROLES.find((r) => r.value === role)?.label || role || "-";
