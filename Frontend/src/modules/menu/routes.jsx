import { lazy } from "react";
const MenuPage = lazy(() => import("./pages/MenuPage"));
import ProtectedRoute from "../auth/components/ProtectedRoute";
import DashboardLayout from "../dashboard/components/DashboardLayout";

export const menuRoutes = [
    {
        path: "/menus",
        element: (<ProtectedRoute requiredPermission="menus.read"><DashboardLayout><MenuPage /></DashboardLayout></ProtectedRoute>),
    },
];
