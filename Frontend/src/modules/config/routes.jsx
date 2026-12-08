import { lazy } from "react";
const ConfigPage = lazy(() => import("./pages/ConfigPage"));
import ProtectedRoute from "../auth/components/ProtectedRoute";
import DashboardLayout from "../dashboard/components/DashboardLayout";

export const configRoutes = [
    {
        path: "/config",
        element: (<ProtectedRoute requiredPermission="config.read"><DashboardLayout><ConfigPage /></DashboardLayout></ProtectedRoute>),
    },
];
