import { lazy } from "react";
const ListPage = lazy(() => import("./pages/ListPage"));
import ProtectedRoute from "../auth/components/ProtectedRoute";
import DashboardLayout from "../dashboard/components/DashboardLayout";

export const workAreaRoutes = [
    {
        path: "/work-areas",
        element: (<ProtectedRoute requiredPermission="work_areas.read"><DashboardLayout><ListPage /></DashboardLayout></ProtectedRoute>),
    },
];
