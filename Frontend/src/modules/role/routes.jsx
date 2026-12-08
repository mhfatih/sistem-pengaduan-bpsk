import { lazy } from "react";
const ListPage = lazy(() => import("./pages/ListPage"));
import ProtectedRoute from "../auth/components/ProtectedRoute";
import DashboardLayout from "../dashboard/components/DashboardLayout";

export const roleRoutes = [
    {
        path: "/roles",
        element: (<ProtectedRoute requiredPermission="roles.read"><DashboardLayout><ListPage /></DashboardLayout></ProtectedRoute>),
    },
];
