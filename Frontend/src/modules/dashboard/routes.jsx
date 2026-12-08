import { lazy } from "react";
const Dashboard = lazy(() => import("./pages/Dashboard"));
import ProtectedRoute from "../auth/components/ProtectedRoute";
import DashboardLayout from "./components/DashboardLayout";

export const dashboardRoutes = [
    {
        path: "/dashboard",
        element: (<ProtectedRoute><DashboardLayout><Dashboard /></DashboardLayout></ProtectedRoute>),
    },
];
