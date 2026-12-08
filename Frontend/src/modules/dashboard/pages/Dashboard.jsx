import React from "react";
import { useAuth } from "../../../shared/hooks/useAuth";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { PageLoading } from "../../../ui";
import StaffDashboard from "./StaffDashboard";
import ConsumerDashboard from "./ConsumerDashboard";

// Petugas WKP ditempatkan lewat user_work_areas, pengguna biasa nggak punya penempatan; sengaja sama dengan visibilitas data di backend
const Dashboard = () => {
  usePageTitle("Beranda");
  const { user, loading } = useAuth();

  if (loading) return <PageLoading text="Memuat dashboard..." />;

  const isStaff = (user?.work_areas?.length || 0) > 0;
  return isStaff ? <StaffDashboard /> : <ConsumerDashboard />;
};

export default Dashboard;
