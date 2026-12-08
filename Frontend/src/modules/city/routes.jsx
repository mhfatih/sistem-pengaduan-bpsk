import { lazy } from "react";
const ListPage = lazy(() => import("./pages/ListPage"));
import ProtectedRoute from "../auth/components/ProtectedRoute";
import DashboardLayout from "../dashboard/components/DashboardLayout";

export const cityRoutes = [
    {
        path: "/cities",
        element: (<ProtectedRoute requiredPermission="cities.read"><DashboardLayout><ListPage /></DashboardLayout></ProtectedRoute>),
    },
];
