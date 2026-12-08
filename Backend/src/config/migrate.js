import { randomUUID } from "node:crypto";
import { db } from "./database.js";
import { KNOWLEDGE_SEED } from "../modules/chat/knowledge.seed.js";

// Migrasi idempotent, jalan tiap server start; satu kolom per perintah biar kompatibel sama TiDB
const COLUMNS = [
  { table: "cases", column: "decision", ddl: "ALTER TABLE cases ADD COLUMN decision VARCHAR(20) DEFAULT NULL" },
  { table: "cases", column: "complaint_evidence_file", ddl: "ALTER TABLE cases ADD COLUMN complaint_evidence_file VARCHAR(255) DEFAULT NULL" },
  { table: "courts", column: "session_number", ddl: "ALTER TABLE courts ADD COLUMN session_number INT DEFAULT NULL" },
  { table: "courts", column: "minutes_file", ddl: "ALTER TABLE courts ADD COLUMN minutes_file VARCHAR(255) DEFAULT NULL" },
  { table: "courts", column: "reporter_present", ddl: "ALTER TABLE courts ADD COLUMN reporter_present TINYINT(1) DEFAULT NULL" },
  { table: "courts", column: "reported_present", ddl: "ALTER TABLE courts ADD COLUMN reported_present TINYINT(1) DEFAULT NULL" },
  { table: "officers", column: "email", ddl: "ALTER TABLE officers ADD COLUMN email VARCHAR(100) DEFAULT NULL" },
  { table: "officers", column: "phone", ddl: "ALTER TABLE officers ADD COLUMN phone VARCHAR(20) DEFAULT NULL" },
  { table: "work_areas", column: "address", ddl: "ALTER TABLE work_areas ADD COLUMN address TEXT" },
  { table: "work_areas", column: "location", ddl: "ALTER TABLE work_areas ADD COLUMN location TEXT" },
  { table: "work_areas", column: "phone", ddl: "ALTER TABLE work_areas ADD COLUMN phone VARCHAR(20) DEFAULT NULL" },
  { table: "work_areas", column: "email", ddl: "ALTER TABLE work_areas ADD COLUMN email VARCHAR(100) DEFAULT NULL" },
  { table: "work_areas", column: "postal_code", ddl: "ALTER TABLE work_areas ADD COLUMN postal_code VARCHAR(10) DEFAULT NULL" },
];

const tableExists = async (table) => {
  const [[row]] = await db.query(
    "SELECT COUNT(*) AS n FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?",
    [table]
  );
  return row.n > 0;
};

const columnExists = async (table, column) => {
  const [[row]] = await db.query(
    "SELECT COUNT(*) AS n FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?",
    [table, column]
  );
  return row.n > 0;
};

// Mengisi nomor urut sidang untuk agenda lama (urut berdasarkan waktu dibuat pada tiap kasus).
const backfillSessionNumbers = async () => {
  const [rows] = await db.query("SELECT id, case_id FROM courts WHERE session_number IS NULL ORDER BY case_id, created_at, id");
  if (rows.length === 0) return 0;
  const counters = new Map();
  for (const r of rows) {
    if (!counters.has(r.case_id)) {
      const [[{ n }]] = await db.query("SELECT COALESCE(MAX(session_number), 0) AS n FROM courts WHERE case_id = ?", [r.case_id]);
      counters.set(r.case_id, n);
    }
    const next = counters.get(r.case_id) + 1;
    counters.set(r.case_id, next);
    await db.query("UPDATE courts SET session_number = ? WHERE id = ?", [next, r.id]);
  }
  return rows.length;
};

// Master petugas per wilayah kerja; collation disamain sama work_areas.id biar JOIN nggak error
const officerTableDdl = ({ ty = "CHAR(36)", cs, co }) => `CREATE TABLE IF NOT EXISTS officers (
  id CHAR(36) NOT NULL PRIMARY KEY,
  work_area_id ${ty} CHARACTER SET ${cs} COLLATE ${co} NOT NULL,
  name VARCHAR(100) NOT NULL,
  role VARCHAR(20) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_officers_work_area (work_area_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

// Kode OTP buat verifikasi email (register) dan ganti email (email_change)
const verificationTableDdl = ({ ty = "CHAR(36)", cs, co }) => `CREATE TABLE IF NOT EXISTS verification_codes (
  user_id ${ty} CHARACTER SET ${cs} COLLATE ${co} NOT NULL,
  purpose VARCHAR(20) NOT NULL,
  new_email VARCHAR(255) DEFAULT NULL,
  otp_hash VARCHAR(255) NOT NULL,
  expires_at DATETIME NOT NULL,
  attempts INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, purpose)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

// Gabungin tabel otp dan email_change_requests lama ke verification_codes
const migrateVerificationCodes = async () => {
  if (!(await tableExists("users"))) return 0;
  let changed = 0;
  if (!(await tableExists("verification_codes"))) {
    const userId = await columnCollation("users", "id");
    if (!userId) return 0;
    await db.query(verificationTableDdl(userId));
    changed++;
    console.log("[migrate] tabel verification_codes dibuat");
  }
  if (await tableExists("otp")) {
    await db.query(
      `INSERT IGNORE INTO verification_codes (user_id, purpose, otp_hash, expires_at, attempts, created_at, updated_at)
       SELECT o.user_id, 'register', o.otp_hash, o.expires_at, o.attempts, o.created_at, o.updated_at
       FROM otp o JOIN users u ON u.id = o.user_id`
    );
    await db.query("DROP TABLE otp");
    changed++;
    console.log("[migrate] tabel otp digabung ke verification_codes");
  }
  if (await tableExists("email_change_requests")) {
    await db.query(
      `INSERT IGNORE INTO verification_codes (user_id, purpose, new_email, otp_hash, expires_at, attempts, created_at, updated_at)
       SELECT e.user_id, 'email_change', e.new_email, e.otp_hash, e.expires_at, e.attempts, e.created_at, e.updated_at
       FROM email_change_requests e JOIN users u ON u.id = e.user_id`
    );
    await db.query("DROP TABLE email_change_requests");
    changed++;
    console.log("[migrate] tabel email_change_requests digabung ke verification_codes");
  }
  return changed;
};

// Riwayat penolakan berkas per kasus. case_id memakai charset dan collation yang sama dengan cases.id.
const rejectionTableDdl = ({ ty = "CHAR(36)", cs, co }, user) => `CREATE TABLE IF NOT EXISTS case_rejections (
  id CHAR(36) NOT NULL PRIMARY KEY,
  case_id ${ty} CHARACTER SET ${cs} COLLATE ${co} NOT NULL,
  reason TEXT NOT NULL,
  rejected_by ${user.ty || "CHAR(36)"} CHARACTER SET ${user.cs} COLLATE ${user.co} NULL,
  rejected_at DATETIME NOT NULL,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_case_rejections_case (case_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

// Alasan penolakan lama dimasukkan sebagai satu entri riwayat
const backfillRejections = async () => {
  const [rows] = await db.query(
    `SELECT id, rejected_reason, verified_at, verified_by FROM cases
     WHERE rejected_reason IS NOT NULL AND rejected_reason <> ''
       AND id NOT IN (SELECT case_id FROM case_rejections)`
  );
  for (const r of rows) {
    await db.query(
      "INSERT INTO case_rejections (id, case_id, reason, rejected_by, rejected_at) VALUES (?, ?, ?, ?, ?)",
      [randomUUID(), r.id, r.rejected_reason, r.verified_by || null, r.verified_at || new Date()]
    );
  }
  return rows.length;
};

// Daftarin modul Daftar Petugas beserta izinnya; hak akses yang sudah diubah nggak ditimpa
const seedOfficerModule = async () => {
  for (const t of ["modules", "permissions", "roles", "role_permissions", "menus"]) {
    if (!(await tableExists(t))) return;
  }

  let [[mod]] = await db.query("SELECT id FROM modules WHERE code = 'officers' LIMIT 1");
  if (!mod) {
    const id = randomUUID();
    await db.query(
      "INSERT INTO modules (id, name, label, code, url, icon) VALUES (?, 'Officers', 'Daftar Petugas', 'officers', '/officers', 'Users')",
      [id]
    );
    mod = { id };
    console.log("[migrate] modul Daftar Petugas didaftarkan");
  }
  // Nama modul sebelumnya "Petugas Sidang"; diganti menjadi "Daftar Petugas" (hanya jika belum diubah manual).
  await db.query("UPDATE modules SET label = 'Daftar Petugas' WHERE code = 'officers' AND label = 'Petugas Sidang'");
  // Label modul sidang sebelumnya "Jadwal Sidang"; diganti menjadi "Persidangan" (hanya jika belum diubah manual).
  await db.query("UPDATE modules SET label = 'Persidangan' WHERE code = 'courts' AND label = 'Jadwal Sidang'");

  const permIds = [];
  for (const action of ["read", "create", "update", "delete"]) {
    const name = `officers.${action}`;
    let [[perm]] = await db.query("SELECT id FROM permissions WHERE name = ? LIMIT 1", [name]);
    if (!perm) {
      const id = randomUUID();
      await db.query("INSERT INTO permissions (id, module_id, name) VALUES (?, ?, ?)", [id, mod.id, name]);
      perm = { id };
      // Izin baru hanya diberikan sekali saat dibuat, supaya perubahan hak akses manual tidak tertimpa.
      const [roles] = await db.query("SELECT id FROM roles WHERE name IN ('Admin', 'Superadmin')");
      for (const r of roles) {
        await db.query("INSERT INTO role_permissions (role_id, permission_id) VALUES (?, ?)", [r.id, id]);
      }
    }
    permIds.push(perm.id);
  }

  const [[menu]] = await db.query("SELECT id FROM menus WHERE module_id = ? LIMIT 1", [mod.id]);
  if (!menu) {
    const [[parent]] = await db.query(
      "SELECT menus.id FROM menus JOIN modules ON modules.id = menus.module_id WHERE modules.code = 'masters' LIMIT 1"
    );
    if (parent) {
      const [[{ next }]] = await db.query("SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM menus WHERE parent_id = ?", [parent.id]);
      await db.query("INSERT INTO menus (id, module_id, parent_id, sort_order) VALUES (?, ?, ?, ?)", [randomUUID(), mod.id, parent.id, next]);
      console.log("[migrate] menu Daftar Petugas ditambahkan di Master Data");
    }
  }
};

// Hapus modul yatim yang nggak punya menu atau rute
const UNUSED_MODULE_CODES = ["role_permissions", "user_roles", "user_territories"];

const removeUnusedModules = async () => {
  for (const t of ["modules", "menus"]) {
    if (!(await tableExists(t))) return;
  }
  for (const code of UNUSED_MODULE_CODES) {
    const [[mod]] = await db.query("SELECT id FROM modules WHERE code = ? LIMIT 1", [code]);
    if (!mod) continue;
    const [[{ n }]] = await db.query("SELECT COUNT(*) AS n FROM menus WHERE module_id = ?", [mod.id]);
    if (n > 0) continue;
    await db.query("DELETE FROM modules WHERE id = ?", [mod.id]);
    console.log(`[migrate] modul tak terpakai "${code}" dihapus`);
  }
};


// complaint_loss diganti loss_material dan loss_physical, data lama disalin dulu
const migrateLossColumns = async () => {
  if (!(await tableExists("cases"))) return 0;
  let changed = 0;
  for (const col of ["loss_material", "loss_physical"]) {
    if (!(await columnExists("cases", col))) {
      await db.query(`ALTER TABLE cases ADD COLUMN ${col} TINYINT(1) NOT NULL DEFAULT 0`);
      changed++;
      console.log(`[migrate] kolom cases.${col} ditambahkan`);
    }
  }
  if (await columnExists("cases", "complaint_loss")) {
    await db.query("UPDATE cases SET loss_material = 1 WHERE complaint_loss LIKE '%Material%'");
    await db.query("UPDATE cases SET loss_physical = 1 WHERE complaint_loss LIKE '%Fisik%'");
    await db.query("ALTER TABLE cases DROP COLUMN complaint_loss");
    changed++;
    console.log("[migrate] cases.complaint_loss disalin ke loss_material dan loss_physical, lalu kolom lama dihapus");
  }
  return changed;
};

// Petugas sidang pindah dari kolom teks di courts ke tabel penghubung officers
const courtOfficerTableDdl = (court, officer, withKeys) => `CREATE TABLE IF NOT EXISTS court_officers (
  id CHAR(36) NOT NULL PRIMARY KEY,
  court_id ${court.ty || "CHAR(36)"} CHARACTER SET ${court.cs} COLLATE ${court.co} NOT NULL,
  officer_id ${officer.ty || "CHAR(36)"} CHARACTER SET ${officer.cs} COLLATE ${officer.co} NOT NULL,
  duty VARCHAR(10) NOT NULL,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_court_officer (court_id, officer_id),
  INDEX idx_court_officers_officer (officer_id)${withKeys ? `,
  CONSTRAINT fk_court_officers_court FOREIGN KEY (court_id) REFERENCES courts (id) ON DELETE CASCADE,
  CONSTRAINT fk_court_officers_officer FOREIGN KEY (officer_id) REFERENCES officers (id) ON DELETE RESTRICT` : ""}
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

// Foreign key tabel hasil migrasi; baris yatim dibersihkan dulu, kalau gagal cuma dicatat di log
const FOREIGN_KEYS = [
  { table: "officers", name: "fk_officers_work_area", column: "work_area_id", refTable: "work_areas", onDelete: "RESTRICT" },
  { table: "verification_codes", name: "fk_verification_user", column: "user_id", refTable: "users", onDelete: "CASCADE", deleteOrphans: true },
  { table: "case_rejections", name: "fk_case_rejections_case", column: "case_id", refTable: "cases", onDelete: "CASCADE", deleteOrphans: true },
  { table: "case_rejections", name: "fk_case_rejections_user", column: "rejected_by", refTable: "users", onDelete: "SET NULL", nullOrphans: true },
  { table: "court_officers", name: "fk_court_officers_court", column: "court_id", refTable: "courts", onDelete: "CASCADE", deleteOrphans: true },
  { table: "court_officers", name: "fk_court_officers_officer", column: "officer_id", refTable: "officers", onDelete: "RESTRICT" },
];

// TiDB menolak FK kalau tipe kolom anak beda dari induk (CHAR vs VARCHAR), jadi disamain dulu
const migrateForeignKeyColumns = async () => {
  let changed = 0;
  const info = async (table, column) => {
    const [[row]] = await db.query(
      "SELECT COLUMN_TYPE AS ty, CHARACTER_SET_NAME AS cs, COLLATION_NAME AS co, IS_NULLABLE AS nullable FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?",
      [table, column]
    );
    return row;
  };
  for (const fk of FOREIGN_KEYS) {
    try {
      if (!(await tableExists(fk.table)) || !(await tableExists(fk.refTable))) continue;
      const child = await info(fk.table, fk.column);
      const parent = await info(fk.refTable, "id");
      if (!child || !parent || !parent.cs || !parent.co) continue;
      if (child.ty === parent.ty && child.cs === parent.cs && child.co === parent.co) continue;
      const [old] = await db.query(
        `SELECT DISTINCT CONSTRAINT_NAME AS name FROM information_schema.KEY_COLUMN_USAGE
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ? AND REFERENCED_TABLE_NAME IS NOT NULL`,
        [fk.table, fk.column]
      );
      for (const o of old) await db.query(`ALTER TABLE \`${fk.table}\` DROP FOREIGN KEY \`${o.name}\``);
      await db.query(
        `ALTER TABLE \`${fk.table}\` MODIFY \`${fk.column}\` ${parent.ty} CHARACTER SET ${parent.cs} COLLATE ${parent.co} ${child.nullable === "YES" ? "NULL" : "NOT NULL"}`
      );
      changed++;
      console.log(`[migrate] kolom ${fk.table}.${fk.column} disamakan dengan ${fk.refTable}.id (${parent.ty})`);
    } catch (err) {
      console.error(`[migrate] penyamaan kolom ${fk.table}.${fk.column} gagal:`, err.message);
    }
  }
  return changed;
};

// Samain collation tabel hasil migrasi ke utf8mb4_unicode_ci
const UNIFIED_COLLATION = "utf8mb4_unicode_ci";
const MIGRATED_TABLES = ["officers", "court_officers", "case_rejections", "verification_codes"];
const migrateTableCollation = async () => {
  const pending = [];
  for (const table of MIGRATED_TABLES) {
    if (!(await tableExists(table))) continue;
    const [[row]] = await db.query(
      "SELECT TABLE_COLLATION AS co FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?",
      [table]
    );
    if (row && row.co !== UNIFIED_COLLATION) pending.push(table);
  }
  if (pending.length === 0) return 0;
  const conn = await db.getConnection();
  try {
    await conn.query("SET FOREIGN_KEY_CHECKS = 0");
    for (const table of pending) {
      await conn.query(`ALTER TABLE \`${table}\` CONVERT TO CHARACTER SET utf8mb4 COLLATE ${UNIFIED_COLLATION}`);
      console.log(`[migrate] collation tabel ${table} diseragamkan menjadi ${UNIFIED_COLLATION}`);
    }
  } catch (err) {
    console.error("[migrate] penyeragaman collation gagal:", err.message);
  } finally {
    try {
      await conn.query("SET FOREIGN_KEY_CHECKS = 1");
    } finally {
      conn.release();
    }
  }
  return pending.length;
};

const migrateForeignKeys = async () => {
  let changed = 0;
  for (const fk of FOREIGN_KEYS) {
    try {
      if (!(await tableExists(fk.table)) || !(await tableExists(fk.refTable))) continue;
      const [[existing]] = await db.query(
        `SELECT COUNT(*) AS n FROM information_schema.KEY_COLUMN_USAGE
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ? AND REFERENCED_TABLE_NAME IS NOT NULL`,
        [fk.table, fk.column]
      );
      if (existing.n > 0) continue;
      const [[orphan]] = await db.query(
        `SELECT COUNT(*) AS n FROM \`${fk.table}\` t
         WHERE t.\`${fk.column}\` IS NOT NULL AND NOT EXISTS (SELECT 1 FROM \`${fk.refTable}\` r WHERE r.id = t.\`${fk.column}\`)`
      );
      if (orphan.n > 0 && fk.nullOrphans) {
        // Kolom yang memang boleh kosong (SET NULL): rujukan ke induk yang sudah tidak ada dikosongkan.
        await db.query(
          `UPDATE \`${fk.table}\` t SET t.\`${fk.column}\` = NULL
           WHERE t.\`${fk.column}\` IS NOT NULL AND NOT EXISTS (SELECT 1 FROM \`${fk.refTable}\` r WHERE r.id = t.\`${fk.column}\`)`
        );
        console.log(`[migrate] ${orphan.n} rujukan yatim pada ${fk.table}.${fk.column} dikosongkan`);
      } else if (orphan.n > 0 && fk.deleteOrphans) {
        // Aturan CASCADE: baris yang induknya sudah tidak ada akan terhapus juga, sehingga baris yatim dibersihkan dahulu.
        await db.query(
          `DELETE t FROM \`${fk.table}\` t
           WHERE t.\`${fk.column}\` IS NOT NULL AND NOT EXISTS (SELECT 1 FROM \`${fk.refTable}\` r WHERE r.id = t.\`${fk.column}\`)`
        );
        console.log(`[migrate] ${orphan.n} baris yatim pada ${fk.table} dihapus (induknya sudah tidak ada)`);
      } else if (orphan.n > 0) {
        console.error(`[migrate] kunci asing ${fk.table}.${fk.column} dilewati: ${orphan.n} baris merujuk data yang tidak ada`);
        continue;
      }
      await db.query(
        `ALTER TABLE \`${fk.table}\` ADD CONSTRAINT ${fk.name} FOREIGN KEY (\`${fk.column}\`) REFERENCES \`${fk.refTable}\` (id) ON DELETE ${fk.onDelete}`
      );
      changed++;
      console.log(`[migrate] kunci asing ${fk.table}.${fk.column} -> ${fk.refTable} ditambahkan`);
    } catch (err) {
      console.error(`[migrate] kunci asing ${fk.table}.${fk.column} gagal dibuat:`, err.message);
    }
  }
  return changed;
};

const columnCollation = async (table, column) => {
  const [[row]] = await db.query(
    "SELECT COLUMN_TYPE AS ty, CHARACTER_SET_NAME AS cs, COLLATION_NAME AS co FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?",
    [table, column]
  );
  return row && row.cs && row.co ? row : null;
};

const PANEL_ROLES = ["Government", "Consumer", "Business"];
const splitNames = (value) => String(value || "").split(/[\n;]+/).map((n) => n.trim()).filter(Boolean);

const findOrCreateOfficer = async (workAreaId, name, roles, fallbackRole) => {
  for (const role of roles) {
    const [[found]] = await db.query("SELECT id FROM officers WHERE work_area_id = ? AND role = ? AND name = ? LIMIT 1", [workAreaId, role, name]);
    if (found) return found.id;
  }
  const id = randomUUID();
  await db.query("INSERT INTO officers (id, work_area_id, name, role, is_active) VALUES (?, ?, ?, ?, 1)", [id, workAreaId, name, fallbackRole]);
  return id;
};

const migrateCourtOfficers = async () => {
  if (!(await tableExists("courts")) || !(await tableExists("officers"))) return 0;
  let changed = 0;
  if (!(await tableExists("court_officers"))) {
    const court = await columnCollation("courts", "id");
    const officer = await columnCollation("officers", "id");
    if (!court || !officer) return 0;
    try {
      await db.query(courtOfficerTableDdl(court, officer, true));
    } catch (err) {
      // Bila kunci asing tidak dapat dibuat (misalnya mesin penyimpanan lama), tabel tetap dibuat tanpa kunci asing.
      console.error("[migrate] kunci asing court_officers gagal dibuat, tabel dibuat tanpa kunci asing:", err.message);
      await db.query(courtOfficerTableDdl(court, officer, false));
    }
    changed++;
    console.log("[migrate] tabel court_officers dibuat");
  }

  const hasPanel = await columnExists("courts", "panel_members");
  const hasClerk = await columnExists("courts", "clerk_name");
  if (!hasPanel && !hasClerk) return changed;

  const named = [hasPanel ? "(c.panel_members IS NOT NULL AND c.panel_members <> '')" : "0", hasClerk ? "(c.clerk_name IS NOT NULL AND c.clerk_name <> '')" : "0"].join(" OR ");
  const [courts] = await db.query(
    `SELECT c.id, ${hasPanel ? "c.panel_members" : "NULL AS panel_members"}, ${hasClerk ? "c.clerk_name" : "NULL AS clerk_name"}, t.work_area_id
     FROM courts c
     JOIN cases cs ON cs.id = c.case_id
     LEFT JOIN cities t ON t.id = cs.city_id
     WHERE (${named}) AND NOT EXISTS (SELECT 1 FROM court_officers co WHERE co.court_id = c.id)`
  );
  let copied = 0;
  for (const c of courts) {
    if (!c.work_area_id) continue;
    const used = new Set();
    const add = async (officerId, duty) => {
      if (used.has(officerId)) return;
      used.add(officerId);
      await db.query("INSERT INTO court_officers (id, court_id, officer_id, duty) VALUES (?, ?, ?, ?)", [randomUUID(), c.id, officerId, duty]);
    };
    // Urutan pada formulir lama: ketua (unsur pemerintah), anggota unsur konsumen, anggota unsur pelaku usaha, lalu anggota tambahan.
    for (const [i, name] of splitNames(c.panel_members).entries()) {
      const slotRole = PANEL_ROLES[i % 3];
      const officerId = await findOrCreateOfficer(c.work_area_id, name, [slotRole, ...PANEL_ROLES.filter((r) => r !== slotRole)], slotRole);
      await add(officerId, i === 0 ? "Chair" : "Member");
    }
    const clerk = String(c.clerk_name || "").trim();
    if (clerk) await add(await findOrCreateOfficer(c.work_area_id, clerk, ["Clerk"], "Clerk"), "Clerk");
    copied++;
  }
  if (copied > 0) console.log(`[migrate] petugas sidang disalin ke court_officers untuk ${copied} sidang`);

  const [[{ pending }]] = await db.query(
    `SELECT COUNT(*) AS pending FROM courts c WHERE (${named}) AND NOT EXISTS (SELECT 1 FROM court_officers co WHERE co.court_id = c.id)`
  );
  if (pending === 0) {
    if (hasPanel) await db.query("ALTER TABLE courts DROP COLUMN panel_members");
    if (hasClerk) await db.query("ALTER TABLE courts DROP COLUMN clerk_name");
    changed++;
    console.log("[migrate] kolom courts.panel_members dan courts.clerk_name dihapus (diganti court_officers)");
  } else {
    console.error(`[migrate] ${pending} sidang belum tersalin ke court_officers, kolom lama dipertahankan`);
  }
  return changed;
};

// Rename istilah lama: regions -> work_areas, territories -> cities, user_regions -> user_work_areas (tabel, kolom, modul, izin)
const TABLE_RENAMES = [["regions", "work_areas"], ["territories", "cities"], ["user_regions", "user_work_areas"]];
const COLUMN_RENAMES = [
  ["cities", "region_id", "work_area_id"],
  ["officers", "region_id", "work_area_id"],
  ["user_work_areas", "region_id", "work_area_id"],
  ["users", "territory_id", "city_id"],
  ["cases", "territory_id", "city_id"],
  ["case_reporteds", "territory_id", "city_id"],
  ["work_areas", "territory_id", "city_id"],
];

const mapTable = (name) => (TABLE_RENAMES.find(([o]) => o === name) || [null, name])[1];
const mapColumn = (table, column) => (COLUMN_RENAMES.find(([t, o]) => t === mapTable(table) && o === column) || [null, null, column])[2];

const migrateRenames = async () => {
  const pendingTables = [];
  for (const [oldName, newName] of TABLE_RENAMES) {
    if ((await tableExists(oldName)) && !(await tableExists(newName))) pendingTables.push([oldName, newName]);
  }
  const pendingColumns = [];
  for (const [table, oldCol, newCol] of COLUMN_RENAMES) {
    const current = TABLE_RENAMES.find(([, n]) => n === table);
    const actual = current && (await tableExists(current[0])) && !(await tableExists(table)) ? current[0] : table;
    if ((await tableExists(actual)) && (await columnExists(actual, oldCol)) && !(await columnExists(actual, newCol))) pendingColumns.push([table, actual, oldCol, newCol]);
  }
  if (pendingTables.length === 0 && pendingColumns.length === 0) return 0;

  // kunci asing yang melibatkan tabel atau kolom yang diganti namanya
  const involved = new Set();
  for (const [o, n] of TABLE_RENAMES) { involved.add(o); involved.add(n); }
  for (const [t] of COLUMN_RENAMES) involved.add(t);
  const names = [...involved];
  const marks = names.map(() => "?").join(",");
  const [fkRows] = await db.query(
    `SELECT k.TABLE_NAME AS tbl, k.CONSTRAINT_NAME AS name, k.COLUMN_NAME AS col, k.REFERENCED_TABLE_NAME AS ref_tbl,
            k.REFERENCED_COLUMN_NAME AS ref_col, k.ORDINAL_POSITION AS pos, r.DELETE_RULE AS del_rule, r.UPDATE_RULE AS upd_rule
     FROM information_schema.KEY_COLUMN_USAGE k
     JOIN information_schema.REFERENTIAL_CONSTRAINTS r ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME AND r.TABLE_NAME = k.TABLE_NAME
     WHERE k.TABLE_SCHEMA = DATABASE() AND k.REFERENCED_TABLE_NAME IS NOT NULL
       AND (k.TABLE_NAME IN (${marks}) OR k.REFERENCED_TABLE_NAME IN (${marks}))
     ORDER BY k.TABLE_NAME, k.CONSTRAINT_NAME, k.ORDINAL_POSITION`,
    [...names, ...names]
  );
  const fks = new Map();
  for (const r of fkRows) {
    const key = `${r.tbl}.${r.name}`;
    if (!fks.has(key)) fks.set(key, { tbl: r.tbl, name: r.name, ref_tbl: r.ref_tbl, del_rule: r.del_rule, upd_rule: r.upd_rule, cols: [], ref_cols: [] });
    fks.get(key).cols.push(r.col);
    fks.get(key).ref_cols.push(r.ref_col);
  }

  // lepas kunci asing, ganti nama tabel dan kolom, pasang kembali kunci asing dengan nama baru
  for (const fk of fks.values()) {
    await db.query(`ALTER TABLE \`${fk.tbl}\` DROP FOREIGN KEY \`${fk.name}\``);
  }
  for (const [oldName, newName] of pendingTables) {
    await db.query(`RENAME TABLE \`${oldName}\` TO \`${newName}\``);
    console.log(`[migrate] tabel ${oldName} diganti namanya menjadi ${newName}`);
  }
  for (const [table, , oldCol, newCol] of pendingColumns) {
    const [[c]] = await db.query(
      `SELECT COLUMN_TYPE AS type, IS_NULLABLE AS nullable, COLUMN_DEFAULT AS def, CHARACTER_SET_NAME AS cs, COLLATION_NAME AS co
       FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      [table, oldCol]
    );
    const charset = c.cs ? ` CHARACTER SET ${c.cs} COLLATE ${c.co}` : "";
    const nullable = c.nullable === "YES" ? " NULL" : " NOT NULL";
    const def = c.def === null || c.def === undefined ? (c.nullable === "YES" ? " DEFAULT NULL" : "") : ` DEFAULT ${db.escape(c.def)}`;
    await db.query(`ALTER TABLE \`${table}\` CHANGE \`${oldCol}\` \`${newCol}\` ${c.type}${charset}${nullable}${def}`);
    console.log(`[migrate] kolom ${table}.${oldCol} diganti namanya menjadi ${newCol}`);
  }
  for (const fk of fks.values()) {
    const tbl = mapTable(fk.tbl);
    const cols = fk.cols.map((c) => `\`${mapColumn(fk.tbl, c)}\``).join(", ");
    const refTbl = mapTable(fk.ref_tbl);
    const refCols = fk.ref_cols.map((c) => `\`${mapColumn(fk.ref_tbl, c)}\``).join(", ");
    await db.query(
      `ALTER TABLE \`${tbl}\` ADD CONSTRAINT \`${fk.name}\` FOREIGN KEY (${cols}) REFERENCES \`${refTbl}\` (${refCols}) ON DELETE ${fk.del_rule} ON UPDATE ${fk.upd_rule}`
    );
  }

  // nama modul dan izin
  if ((await tableExists("modules")) && (await tableExists("permissions"))) {
    await db.query("UPDATE modules SET code = 'work_areas', url = '/work-areas', name = IF(name = 'Regions', 'WorkAreas', name) WHERE code = 'regions'");
    await db.query("UPDATE modules SET code = 'cities', url = '/cities', name = IF(name = 'Territories', 'Cities', name) WHERE code = 'territories'");
    await db.query("UPDATE permissions SET name = CONCAT('work_areas.', SUBSTRING(name, 9)) WHERE name LIKE 'regions.%'");
    await db.query("UPDATE permissions SET name = CONCAT('cities.', SUBSTRING(name, 13)) WHERE name LIKE 'territories.%'");
  }
  return pendingTables.length + pendingColumns.length;
};

// Samain nama FK dan indeks yang masih pakai istilah lama
const CONSTRAINT_RENAMES = [
  { table: "cases", oldFk: "cases_ibfk_2", newFk: "fk_cases_city", oldIndex: "cases_ibfk_2", newIndex: "fk_cases_city" },
  { table: "case_reporteds", oldFk: "case_reporteds_ibfk_2", newFk: "fk_case_reporteds_city", oldIndex: "case_reporteds_ibfk_2", newIndex: "fk_case_reporteds_city" },
  { table: "cities", oldFk: "territories_ibfk_1", newFk: "fk_cities_work_area", oldIndex: "region_id", newIndex: "fk_cities_work_area" },
  { table: "officers", oldFk: "fk_officers_region", newFk: "fk_officers_work_area", oldIndex: "idx_hearing_officers_region", newIndex: "idx_officers_work_area" },
  { table: "users", oldFk: "fk_users_territory", newFk: "fk_users_city", oldIndex: "fk_users_territory", newIndex: "fk_users_city" },
  { table: "user_work_areas", oldFk: "user_regions_ibfk_1", newFk: "fk_user_work_areas_user", oldIndex: null, newIndex: null },
  { table: "user_work_areas", oldFk: "user_regions_ibfk_2", newFk: "fk_user_work_areas_work_area", oldIndex: "region_id", newIndex: "fk_user_work_areas_work_area" },
];

const indexExists = async (table, index) => {
  const [[row]] = await db.query(
    "SELECT COUNT(*) AS n FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?",
    [table, index]
  );
  return row.n > 0;
};

const migrateConstraintNames = async () => {
  let changed = 0;
  for (const { table, oldFk, newFk, oldIndex, newIndex } of CONSTRAINT_RENAMES) {
    if (!(await tableExists(table))) continue;
    const [rows] = await db.query(
      `SELECT k.COLUMN_NAME AS col, k.REFERENCED_TABLE_NAME AS ref_tbl, k.REFERENCED_COLUMN_NAME AS ref_col,
              r.DELETE_RULE AS del_rule, r.UPDATE_RULE AS upd_rule
       FROM information_schema.KEY_COLUMN_USAGE k
       JOIN information_schema.REFERENTIAL_CONSTRAINTS r ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME AND r.TABLE_NAME = k.TABLE_NAME
       WHERE k.TABLE_SCHEMA = DATABASE() AND k.TABLE_NAME = ? AND k.CONSTRAINT_NAME = ? ORDER BY k.ORDINAL_POSITION`,
      [table, oldFk]
    );
    if (rows.length === 0) continue;
    await db.query(`ALTER TABLE \`${table}\` DROP FOREIGN KEY \`${oldFk}\``);
    if (oldIndex && newIndex && oldIndex !== newIndex && (await indexExists(table, oldIndex)) && !(await indexExists(table, newIndex))) {
      try {
        await db.query(`ALTER TABLE \`${table}\` RENAME INDEX \`${oldIndex}\` TO \`${newIndex}\``);
      } catch {
        // Versi MySQL/MariaDB lama tidak mendukung RENAME INDEX: indeks dibuat ulang dengan nama baru.
        try {
          const [idx] = await db.query(
            "SELECT COLUMN_NAME AS col, NON_UNIQUE AS non_unique FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ? ORDER BY SEQ_IN_INDEX",
            [table, oldIndex]
          );
          const idxCols = idx.map((r) => `\`${r.col}\``).join(", ");
          await db.query(
            `ALTER TABLE \`${table}\` DROP INDEX \`${oldIndex}\`, ADD ${idx[0].non_unique ? "" : "UNIQUE "}INDEX \`${newIndex}\` (${idxCols})`
          );
        } catch (err) {
          console.error(`[migrate] indeks ${table}.${oldIndex} tidak dapat diganti namanya:`, err.message);
        }
      }
    }
    const cols = rows.map((r) => `\`${r.col}\``).join(", ");
    const refCols = rows.map((r) => `\`${r.ref_col}\``).join(", ");
    await db.query(
      `ALTER TABLE \`${table}\` ADD CONSTRAINT \`${newFk}\` FOREIGN KEY (${cols}) REFERENCES \`${rows[0].ref_tbl}\` (${refCols}) ON DELETE ${rows[0].del_rule} ON UPDATE ${rows[0].upd_rule}`
    );
    changed++;
    console.log(`[migrate] kunci asing ${table}.${oldFk} diganti namanya menjadi ${newFk}`);
  }
  return changed;
};

// Tabel basis pengetahuan dan log chatbot, beserta modul, izin, dan menunya
const seedChatbotModule = async () => {
  await db.query(`CREATE TABLE IF NOT EXISTS chat_logs (
    id CHAR(36) NOT NULL PRIMARY KEY,
    question TEXT NOT NULL,
    answer TEXT,
    sections VARCHAR(100) DEFAULT NULL,
    status VARCHAR(10) NOT NULL,
    user_id CHAR(36) DEFAULT NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_chat_logs_created (created_at),
    INDEX idx_chat_logs_status (status)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  // Isi awal hanya dimasukkan saat tabel baru dibuat, supaya perubahan atau penghapusan oleh admin tidak tertimpa.
  if (!(await tableExists("chat_knowledge"))) {
    await db.query(`CREATE TABLE chat_knowledge (
      id CHAR(36) NOT NULL PRIMARY KEY,
      code VARCHAR(10) NOT NULL UNIQUE,
      title VARCHAR(150) NOT NULL,
      content TEXT NOT NULL,
      keywords VARCHAR(500) DEFAULT NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      sort_order INT NOT NULL,
      updated_by CHAR(36) DEFAULT NULL,
      created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
    for (const [i, k] of KNOWLEDGE_SEED.entries()) {
      await db.query(
        "INSERT INTO chat_knowledge (id, code, title, content, sort_order) VALUES (?, ?, ?, ?, ?)",
        [randomUUID(), k.code, k.title, k.content, i + 1]
      );
    }
    console.log("[migrate] tabel chat_knowledge dibuat dan diisi data awal");
  }

  for (const t of ["modules", "permissions", "roles", "role_permissions", "menus"]) {
    if (!(await tableExists(t))) return;
  }
  let [[mod]] = await db.query("SELECT id FROM modules WHERE code = 'chatbot' LIMIT 1");
  if (!mod) {
    const id = randomUUID();
    await db.query(
      "INSERT INTO modules (id, name, label, code, url, icon) VALUES (?, 'Chatbot', 'Chatbot', 'chatbot', '/chatbot', 'MessageSquare')",
      [id]
    );
    mod = { id };
    console.log("[migrate] modul Chatbot didaftarkan");
  }
  for (const action of ["read", "create", "update", "delete"]) {
    const name = `chatbot.${action}`;
    const [[perm]] = await db.query("SELECT id FROM permissions WHERE name = ? LIMIT 1", [name]);
    if (perm) continue;
    const id = randomUUID();
    await db.query("INSERT INTO permissions (id, module_id, name) VALUES (?, ?, ?)", [id, mod.id, name]);
    // Izin baru hanya diberikan sekali saat dibuat, supaya perubahan hak akses manual tidak tertimpa.
    const [roles] = await db.query("SELECT id FROM roles WHERE name = 'Superadmin'");
    for (const r of roles) {
      await db.query("INSERT INTO role_permissions (role_id, permission_id) VALUES (?, ?)", [r.id, id]);
    }
  }
  const [[menu]] = await db.query("SELECT id FROM menus WHERE module_id = ? LIMIT 1", [mod.id]);
  if (!menu) {
    // Ditempatkan di dalam grup Pengaturan, sebelum urutan terakhirnya bila grup tersedia.
    const [[parent]] = await db.query(
      "SELECT menus.id FROM menus JOIN modules ON modules.id = menus.module_id WHERE modules.code = 'settings' AND menus.parent_id IS NULL LIMIT 1"
    );
    const parentId = parent?.id || null;
    const [[{ next }]] = await db.query("SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM menus WHERE parent_id <=> ?", [parentId]);
    await db.query("INSERT INTO menus (id, module_id, parent_id, sort_order) VALUES (?, ?, ?, ?)", [randomUUID(), mod.id, parentId, next]);
    console.log("[migrate] menu Chatbot ditambahkan");
  }
};

export const runMigrations = async () => {
  try {
    const present = new Map();
    let added = 0;
    added += await migrateRenames();
    added += await migrateConstraintNames();
    added += await migrateTableCollation();
    // Tabel master petugas sebelumnya bernama hearing_officers; diganti menjadi officers agar sama dengan nama modulnya.
    if ((await tableExists("hearing_officers")) && !(await tableExists("officers"))) {
      await db.query("RENAME TABLE hearing_officers TO officers");
      added++;
      console.log("[migrate] tabel hearing_officers diganti namanya menjadi officers");
    }
    for (const { table, column, ddl } of COLUMNS) {
      if (!present.has(table)) present.set(table, await tableExists(table));
      if (!present.get(table)) continue;
      if (await columnExists(table, column)) continue;
      await db.query(ddl);
      added++;
      console.log(`[migrate] kolom ${table}.${column} ditambahkan`);
    }
    if (present.get("work_areas")) {
      const [[workAreaId]] = await db.query(
        "SELECT COLUMN_TYPE AS ty, CHARACTER_SET_NAME AS cs, COLLATION_NAME AS co FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'work_areas' AND COLUMN_NAME = 'id'"
      );
      if (workAreaId && workAreaId.cs && workAreaId.co) {
        if (!(await tableExists("officers"))) {
          await db.query(officerTableDdl(workAreaId));
          added++;
          console.log("[migrate] tabel officers dibuat");
        } else {
          const [[current]] = await db.query(
            "SELECT COLLATION_NAME AS co FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'officers' AND COLUMN_NAME = 'work_area_id'"
          );
          if (current && current.co !== workAreaId.co) {
            await db.query(`ALTER TABLE officers MODIFY work_area_id CHAR(36) CHARACTER SET ${workAreaId.cs} COLLATE ${workAreaId.co} NOT NULL`);
            added++;
            console.log("[migrate] collation officers.work_area_id disamakan dengan work_areas.id");
          }
        }
      }
    }
    added += await migrateVerificationCodes();
    if ((await tableExists("cases")) && !(await tableExists("case_rejections"))) {
      const [[caseId]] = await db.query(
        "SELECT COLUMN_TYPE AS ty, CHARACTER_SET_NAME AS cs, COLLATION_NAME AS co FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'cases' AND COLUMN_NAME = 'id'"
      );
      const [[userId]] = await db.query(
        "SELECT COLUMN_TYPE AS ty, CHARACTER_SET_NAME AS cs, COLLATION_NAME AS co FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'id'"
      );
      if (caseId && caseId.cs && caseId.co && userId && userId.cs && userId.co) {
        await db.query(rejectionTableDdl(caseId, userId));
        added++;
        console.log("[migrate] tabel case_rejections dibuat");
      }
    }
    if (await tableExists("case_rejections")) {
      // Tabel yang sempat dibuat dengan collation berbeda dari users.id disamakan agar JOIN tidak error.
      const [[uid]] = await db.query(
        "SELECT COLUMN_TYPE AS ty, COLLATION_NAME AS co, CHARACTER_SET_NAME AS cs FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'id'"
      );
      const [[rb]] = await db.query(
        "SELECT COLLATION_NAME AS co FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'case_rejections' AND COLUMN_NAME = 'rejected_by'"
      );
      if (uid && rb && uid.co && rb.co !== uid.co) {
        await db.query(`ALTER TABLE case_rejections MODIFY rejected_by CHAR(36) CHARACTER SET ${uid.cs} COLLATE ${uid.co} NULL`);
        console.log("[migrate] collation case_rejections.rejected_by disamakan dengan users.id");
      }
      const filled = await backfillRejections();
      if (filled > 0) console.log(`[migrate] riwayat penolakan diisi untuk ${filled} kasus`);
    }
    await seedOfficerModule();
    await seedChatbotModule();
    await removeUnusedModules();
    added += await migrateLossColumns();
    added += await migrateCourtOfficers();
    added += await migrateForeignKeyColumns();
    added += await migrateForeignKeys();
    if (present.get("courts")) {
      const filled = await backfillSessionNumbers();
      if (filled > 0) console.log(`[migrate] nomor urut sidang diisi untuk ${filled} agenda`);
    }
    if (added === 0) console.log("[migrate] skema database sudah mutakhir");
  } catch (err) {
    // Gagal migrasi tidak boleh menghentikan server; fitur yang butuh kolom baru akan memberi error jelas di log.
    console.error("[migrate] gagal menjalankan migrasi:", err.message);
  }
};
