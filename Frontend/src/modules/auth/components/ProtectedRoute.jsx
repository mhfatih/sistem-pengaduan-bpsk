import React from "react";
import { Navigate } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "../../../shared/hooks/useAuth";
import { Button, Spinner } from "../../../ui";

const ProtectedRoute = ({ children, requiredPermission }) => {
  const { loading, isAuth, permissions: userPermissions } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 bg-canvas text-sm text-muted">
        <Spinner /> Memverifikasi akun...
      </div>
    );
  }

  if (!isAuth) return <Navigate to="/login" replace />;

  if (requiredPermission && !userPermissions.includes(requiredPermission)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas p-6 text-center">
        <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-bad-soft text-bad">
          <ShieldAlert size={28} />
        </span>
        <p className="text-sm font-semibold text-muted">403</p>
        <h1 className="mt-1 text-xl font-semibold text-ink">Akses terbatas</h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
          Akun Anda tidak memiliki izin untuk membuka halaman ini. Hubungi admin bila ini sebuah kesalahan.
        </p>
        <Button className="mt-6" variant="primary" onClick={() => window.history.back()}>
          Kembali ke halaman sebelumnya
        </Button>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
