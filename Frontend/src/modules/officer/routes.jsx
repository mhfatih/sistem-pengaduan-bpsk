import { lazy } from "react";
const ListPage = lazy(() => import("./pages/ListPage"));
import ProtectedRoute from "../auth/components/ProtectedRoute";
import DashboardLayout from "../dashboard/components/DashboardLayout";

export const officerRoutes = [
    {
        path: "/officers",
        element: (<ProtectedRoute requiredPermission="officers.read"><DashboardLayout><ListPage /></DashboardLayout></ProtectedRoute>),
    },
];
