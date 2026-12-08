import { lazy } from "react";
const ListPage = lazy(() => import("./pages/ListPage"));
import ProtectedRoute from "../auth/components/ProtectedRoute";
import DashboardLayout from "../dashboard/components/DashboardLayout";

export const courtRoutes = [
    {
        path: "/courts",
        element: (<ProtectedRoute><DashboardLayout><ListPage /></DashboardLayout></ProtectedRoute>),
    },
];
