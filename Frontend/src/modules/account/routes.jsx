import { lazy } from "react";
const ChangePasswordPage = lazy(() => import("./pages/ChangePasswordPage"));
const DetailPage = lazy(() => import("./pages/DetailPage"));
import ProtectedRoute from "../auth/components/ProtectedRoute";
import DashboardLayout from "../dashboard/components/DashboardLayout";

export const accountRoutes = [
    {
        path: "/profile",
        element: (<ProtectedRoute><DashboardLayout><DetailPage /></DashboardLayout></ProtectedRoute>),
    },
    {
        path: "/change-password",
        element: (<ProtectedRoute><DashboardLayout><ChangePasswordPage /></DashboardLayout></ProtectedRoute>),
    },
];
