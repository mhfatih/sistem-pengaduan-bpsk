import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../../shared/hooks/useAuth";
import { Spinner } from "../../../ui";

// Kebalikan ProtectedRoute: halaman login/daftar hanya untuk tamu. Bila sesi masih valid, langsung ke dashboard.
const GuestOnlyRoute = ({ children }) => {
  const { loading, isAuth } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 bg-canvas text-sm text-muted">
        <Spinner /> Memeriksa sesi...
      </div>
    );
  }

  if (isAuth) return <Navigate to="/dashboard" replace />;
  return children;
};

export default GuestOnlyRoute;
