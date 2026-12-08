import path from "path";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { checkDBConnection } from "./config/database.js";
import { authMiddleware } from "./middlewares/auth.middleware.js";
import { notifyDashboard } from "./utils/dashboardEvents.js";

import usersRoutes from "./modules/user/route/route.js";
import authRoutes from "./modules/auth/route/route.js";
import configRoutes from "./modules/config/route/route.js";
import moduleRoutes from "./modules/module/route/route.js";
import menuRoutes from "./modules/menu/route/route.js";
import rolesRoutes from "./modules/role/route/route.js";
import permissionsRoutes from "./modules/permission/route/route.js";
import cityRoutes from "./modules/city/route/route.js";
import workAreaRoutes from "./modules/workArea/route/route.js";
import caseRoutes from "./modules/case/route/route.js";
import officerRoutes from "./modules/officer/route/route.js";
import caseReporterRoutes from "./modules/caseReporter/route/route.js";
import caseReportedRoutes from "./modules/caseReported/route/route.js";
import caseComplaintRoutes from "./modules/caseComplaint/route/route.js";
import caseChronologyRoutes from "./modules/caseChronology/route/route.js";
import courtRoutes from "./modules/court/route/route.js";
import dashboardRoutes from "./modules/dashboard/route/route.js";
import profileRoutes from "./modules/profile/route/route.js";
import chatRoutes from "./modules/chat/route/route.js";
import visitRoutes from "./modules/visit/route/route.js";

import rolePermissionRoutes from "./modules/rolePermission/route/route.js";
import userRoleRoutes from "./modules/userRole/route/route.js";
import userWorkAreaRoutes from "./modules/userWorkArea/route/route.js";

const app = express();
// Satu proxy tepercaya (Railway), biar rate limit baca IP asli dari X-Forwarded-For
app.set("trust proxy", 1);
// Header keamanan dasar; HSTS cuma dikirim kalau koneksinya HTTPS
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  if (req.secure) res.setHeader("Strict-Transport-Security", "max-age=15552000; includeSubDomains");
  next();
});
app.use(cors({
  // Boleh lebih dari satu asal, dipisah koma (mis. dua frontend yang berjalan bersamaan).
  origin: (process.env.CORS_ORIGIN || "http://localhost:5173").split(",").map((o) => o.trim()).filter(Boolean),
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());
checkDBConnection();

app.get("/api", (req, res) => {
  res.json({ message: "API is running..." });
});

app.get("/health/db", async (req, res) => {
  const ok = await checkDBConnection();
  if (ok) return res.json({ status: "connected" });

  return res.status(500).json({
    status: "error",
    message: "Database not connected",
  });
});

app.get("/api/me", authMiddleware, (req, res) => {
  res.json({
    message: "User terautentikasi",
    user: req.user,
  });
});

app.use(["/api/cases", "/api/case-reported", "/api/courts"], notifyDashboard);

app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/config", configRoutes);
app.use("/api/modules", moduleRoutes);
app.use("/api/menus", menuRoutes);
app.use("/api/roles", rolesRoutes);
app.use("/api/permissions", permissionsRoutes);
app.use("/api/cities", cityRoutes);
app.use("/api/work-areas", workAreaRoutes);
app.use("/api/officers", officerRoutes);
app.use("/api/cases", caseRoutes);
app.use("/api/cases", caseReporterRoutes);
app.use("/api/case-reported", caseReportedRoutes);
app.use("/api/cases", caseComplaintRoutes);
app.use("/api/cases", caseChronologyRoutes);
app.use("/api/courts", courtRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/visits", visitRoutes);

app.use("/api/role-permissions", rolePermissionRoutes);
app.use("/api/user-roles", userRoleRoutes);
app.use("/api/user-work-areas", userWorkAreaRoutes);

app.use("/public", express.static(path.join(process.cwd(), "uploads/public")));

// Error upload (format/ukuran salah) dibalas JSON 400, bukan halaman HTML 500
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const isUpload = err?.name === "MulterError" || ["Format file tidak diizinkan", "Isi berkas tidak sesuai dengan format yang diizinkan"].includes(err?.message);
  // Galat dari parser permintaan (badan terlalu besar, JSON rusak) membawa status 4xx sendiri.
  const clientStatus = Number.isInteger(err?.status) && err.status >= 400 && err.status < 500 ? err.status : null;
  let message = typeof err?.message === "string" && err.message ? err.message : "Terjadi kesalahan pada server";
  if (err?.code === "LIMIT_FILE_SIZE") message = "Ukuran berkas maksimal 5 MB";
  else if (err?.type === "entity.too.large") message = "Ukuran data yang dikirim terlalu besar";
  else if (err?.type === "entity.parse.failed") message = "Format data yang dikirim tidak valid";
  else if (err?.http_code) message = "Berkas tidak dapat diproses; pastikan berkas tidak rusak";
  const status = clientStatus || (isUpload || err?.http_code ? 400 : 500);
  res.status(status).json({ message });
});

export default app;
