// Pengecekan akses berbasis work_area: boleh kalau pemilik data atau wilayahnya cocok. Dipusatkan di sini biar konsisten

export const getUserWorkAreaIds = (user) => user.work_areas.map((r) => r.work_area_id);

export const hasPermission = (user, name) => (user.permissions || []).includes(name);

// Ownership atau work_area: aksi yang boleh dilakukan pemilik maupun petugas wilayah (mis. saat Draft)
export const assertOwnerOrWorkAreaAccess = (user, record, work_areas = getUserWorkAreaIds(user)) => {
  const allowed = record.user_id === user.id || work_areas.includes(record.work_area_id);
  if (!allowed) throw new Error("Forbidden");
};

// Work_area saja: aksi khusus petugas wilayah (verifikasi, jadwal sidang)
export const assertWorkAreaAccess = (user, record, work_areas = getUserWorkAreaIds(user)) => {
  if (!work_areas.includes(record.work_area_id)) throw new Error("Forbidden");
};
