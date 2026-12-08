import { db } from "../../../config/database.js";

// Aturan visibilitas sama dengan case/repository.js: punya sendiri selalu kelihatan, punya orang lain di wilayah yang sama kelihatan kecuali Draft/Rejected
export const scopeToWorkArea = (workAreaId) => Object.assign([workAreaId], { exact: true });

// Petugas: semua pengaduan non-Draf di wilayahnya dihitung, termasuk buatannya sendiri; Rejected milik orang lain tetap disembunyikan
const buildVisibility = (user_id, work_areas) => {
  if (work_areas && work_areas.exact) {
    return {
      clause: `(cities.work_area_id = ? AND cases.status <> 'Draft' AND (cases.user_id = ? OR cases.status <> 'Rejected'))`,
      params: [work_areas[0], user_id],
    };
  }
  if (work_areas && work_areas.length > 0) {
    const placeholders = work_areas.map(() => "?").join(",");
    return {
      clause: `(cases.status <> 'Draft' AND (cases.user_id = ? OR (cities.work_area_id IN (${placeholders}) AND cases.status <> 'Rejected')))`,
      params: [user_id, ...work_areas],
    };
  }
  return { clause: `cases.user_id = ?`, params: [user_id] };
};

// DATE(col) BETWEEN nggak bisa pakai index, jadi dipakai >= dan < (sampai + 1 hari)
const dateRangeClause = (column) => `${column} >= ? AND ${column} < DATE_ADD(?, INTERVAL 1 DAY)`;

export const countCasesByStatus = async (user_id, work_areas, dateFrom, dateTo) => {
  const { clause, params } = buildVisibility(user_id, work_areas);
  const [rows] = await db.query(
    `
    SELECT cases.status, COUNT(*) as total
    FROM cases
    LEFT JOIN cities ON cities.id = cases.city_id
    WHERE ${clause} AND ${dateRangeClause("cases.created_at")}
    GROUP BY cases.status
    `,
    [...params, dateFrom, dateTo]
  );
  return rows;
};

export const getUpcomingCourts = async (limit, user_id, work_areas) => {
  const { clause, params } = buildVisibility(user_id, work_areas);
  const [rows] = await db.query(
    `
    SELECT courts.id, courts.date, courts.time, courts.status, courts.case_id, courts.session_number,
      cases.case_number, cases.reporter_name, cities.name AS city_name, work_areas.name AS work_area_name
    FROM courts
    JOIN cases ON cases.id = courts.case_id
    LEFT JOIN cities ON cities.id = cases.city_id
    LEFT JOIN work_areas ON work_areas.id = cities.work_area_id
    WHERE courts.date >= CURDATE() AND courts.status IN ('Scheduled','Rescheduled') AND ${clause}
    ORDER BY courts.date ASC, courts.time ASC
    LIMIT ?
    `,
    [...params, limit]
  );
  return rows;
};

export const getRecentCases = async (limit, user_id, work_areas) => {
  const { clause, params } = buildVisibility(user_id, work_areas);
  const [rows] = await db.query(
    `
    SELECT cases.id, cases.case_number, cases.reporter_name, cases.status, cases.created_at,
      cities.name AS city_name, work_areas.name AS work_area_name
    FROM cases
    LEFT JOIN cities ON cities.id = cases.city_id
    LEFT JOIN work_areas ON cities.work_area_id = work_areas.id
    WHERE ${clause}
    ORDER BY cases.created_at DESC
    LIMIT ?
    `,
    [...params, limit]
  );
  return rows;
};

// LEFT JOIN dari cities biar city tanpa aduan tetap muncul dengan total 0. User tanpa work_area pakai query lama
export const countCasesByCity = async (user_id, work_areas, dateFrom, dateTo) => {
  if (work_areas && work_areas.length > 0) {
    const placeholders = work_areas.map(() => "?").join(",");
    const [rows] = await db.query(
      `
      SELECT cities.id, cities.name AS city_name, COUNT(cases.id) as total
      FROM cities
      LEFT JOIN cases
        ON cases.city_id = cities.id
        AND ${dateRangeClause("cases.created_at")}
        AND cases.status <> 'Draft' AND (cases.user_id = ? OR cases.status <> 'Rejected')
      WHERE cities.work_area_id IN (${placeholders})
      GROUP BY cities.id, cities.name
      ORDER BY total DESC, cities.name ASC
      `,
      [dateFrom, dateTo, user_id, ...work_areas]
    );
    return rows;
  }

  const { clause, params } = buildVisibility(user_id, work_areas);
  const [rows] = await db.query(
    `
    SELECT cities.id, cities.name AS city_name, COUNT(*) as total
    FROM cases
    JOIN cities ON cities.id = cases.city_id
    WHERE ${clause} AND ${dateRangeClause("cases.created_at")}
    GROUP BY cities.id, cities.name
    ORDER BY total DESC, cities.name ASC
    `,
    [...params, dateFrom, dateTo]
  );
  return rows;
};

// Total kerugian dari kasus Completed, diukur dari completed_at
export const sumLossAmount = async (user_id, work_areas, dateFrom, dateTo) => {
  const { clause, params } = buildVisibility(user_id, work_areas);
  const [[row]] = await db.query(
    `
    SELECT COALESCE(SUM(cases.loss_amount), 0) as total
    FROM cases
    LEFT JOIN cities ON cities.id = cases.city_id
    WHERE ${clause} AND cases.status = 'Completed' AND ${dateRangeClause("cases.completed_at")}
    `,
    [...params, dateFrom, dateTo]
  );
  return Number(row.total) || 0;
};

// Aduan masuk per hari (chart tren)
export const countCasesByDay = async (user_id, work_areas, dateFrom, dateTo) => {
  const { clause, params } = buildVisibility(user_id, work_areas);
  const [rows] = await db.query(
    `
    SELECT DATE(cases.created_at) as day, COUNT(*) as total
    FROM cases
    LEFT JOIN cities ON cities.id = cases.city_id
    WHERE ${clause} AND ${dateRangeClause("cases.created_at")}
    GROUP BY DATE(cases.created_at)
    ORDER BY day ASC
    `,
    [...params, dateFrom, dateTo]
  );
  return rows;
};

// Kasus selesai per hari, diukur dari completed_at
export const countCompletedCasesByDay = async (user_id, work_areas, dateFrom, dateTo) => {
  const { clause, params } = buildVisibility(user_id, work_areas);
  const [rows] = await db.query(
    `
    SELECT DATE(cases.completed_at) as day, COUNT(*) as total
    FROM cases
    LEFT JOIN cities ON cities.id = cases.city_id
    WHERE ${clause} AND cases.status = 'Completed' AND ${dateRangeClause("cases.completed_at")}
    GROUP BY DATE(cases.completed_at)
    ORDER BY day ASC
    `,
    [...params, dateFrom, dateTo]
  );
  return rows;
};

// Total kerugian per hari, diukur dari completed_at
export const sumLossAmountByDay = async (user_id, work_areas, dateFrom, dateTo) => {
  const { clause, params } = buildVisibility(user_id, work_areas);
  const [rows] = await db.query(
    `
    SELECT DATE(cases.completed_at) as day, COALESCE(SUM(cases.loss_amount), 0) as total
    FROM cases
    LEFT JOIN cities ON cities.id = cases.city_id
    WHERE ${clause} AND cases.status = 'Completed' AND ${dateRangeClause("cases.completed_at")}
    GROUP BY DATE(cases.completed_at)
    ORDER BY day ASC
    `,
    [...params, dateFrom, dateTo]
  );
  return rows;
};


// Ringkasan pengaduan yang dibuat petugas sendiri (bukan dari masyarakat), seluruh waktu, termasuk draf miliknya.
export const getOwnStats = async (user_id) => {
  const [rows] = await db.query(
    `SELECT status, COUNT(*) AS total FROM cases WHERE user_id = ? GROUP BY status`,
    [user_id]
  );
  return rows;
};

export const getOwnRecentCases = async (limit, user_id) => {
  const [rows] = await db.query(
    `
    SELECT cases.id, cases.case_number, cases.status, cases.created_at, cities.name AS city_name
    FROM cases
    LEFT JOIN cities ON cities.id = cases.city_id
    WHERE cases.user_id = ?
    ORDER BY cases.created_at DESC
    LIMIT ?
    `,
    [user_id, limit]
  );
  return rows;
};
