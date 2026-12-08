import { Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { HelpCircle } from "lucide-react";
import { Button, PageLoading } from "../ui";
import { authRoutes } from "../modules/auth/routes";
import { accountRoutes } from "../modules/account/routes";
import { configRoutes } from "../modules/config/routes";
import { dashboardRoutes } from "../modules/dashboard/routes";
import { landingRoutes } from "../modules/landing/routes";
import { caseRoutes } from "../modules/case/routes";
import { courtRoutes } from "../modules/court/routes";
import { moduleRoutes } from "../modules/module/routes";
import { userRoutes } from "../modules/user/routes";
import { cityRoutes } from "../modules/city/routes";
import { roleRoutes } from "../modules/role/routes";
import { menuRoutes } from "../modules/menu/routes";
import { workAreaRoutes } from "../modules/workArea/routes";
import { officerRoutes } from "../modules/officer/routes";
import { chatbotRoutes } from "../modules/chatbot/routes";

const AppRoutes = () => {
  const allRoutes = [
    ...landingRoutes,
    ...authRoutes,
    ...accountRoutes,
    ...configRoutes,
    ...dashboardRoutes,
    ...caseRoutes,
    ...courtRoutes,
    ...moduleRoutes,
    ...userRoutes,
    ...cityRoutes,
    ...roleRoutes,
    ...menuRoutes,
    ...workAreaRoutes,
    ...officerRoutes,
    ...chatbotRoutes,
  ];

  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-canvas"><PageLoading text="Memuat halaman..." /></div>}>
      <Routes>
        {/* Render semua rute yang valid */}
        {allRoutes.map((route, index) => (
          <Route key={index} path={route.path} element={route.element} />
        ))}

        {/* Rute cadangan untuk alamat yang tidak ditemukan */}
        <Route
          path="*"
          element={
            <div className="flex min-h-screen flex-col items-center justify-center bg-canvas p-6 text-center">
              <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-subtle text-muted">
                <HelpCircle size={28} />
              </span>
              <p className="text-sm font-semibold text-muted">404</p>
              <h1 className="mt-1 text-xl font-semibold text-ink">Halaman tidak ditemukan</h1>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
                Alamat yang Anda tuju tidak terdaftar di sistem atau sedang dalam pengembangan.
              </p>
              <Button className="mt-6" variant="primary" onClick={() => window.history.back()}>
                Kembali ke halaman sebelumnya
              </Button>
            </div>
          }
        />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;
