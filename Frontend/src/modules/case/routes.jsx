import { lazy } from "react";
const ListPage = lazy(() => import("./pages/ListPage"));
const DetailPage = lazy(() => import("./pages/DetailPage"));
const ReporterPage = lazy(() => import("./pages/ReporterPage"));
const ReportedPage = lazy(() => import("./pages/ReportedPage"));
const ComplaintPage = lazy(() => import("./pages/ComplaintPage"));
const ChronologyPage = lazy(() => import("./pages/ChronologyPage"));
const VerifyPage = lazy(() => import("./pages/VerifyPage"));
const CompletePage = lazy(() => import("./pages/CompletePage"));
import ProtectedRoute from "../auth/components/ProtectedRoute";
import DashboardLayout from "../dashboard/components/DashboardLayout";

export const caseRoutes = [
    {
        path: "/cases",
        element: (<ProtectedRoute><DashboardLayout><ListPage /></DashboardLayout></ProtectedRoute>),
    },
    {
        path: "/cases/:id/view",
        element: (<ProtectedRoute><DashboardLayout><DetailPage /></DashboardLayout></ProtectedRoute>),
    },
    {
        path: "/cases/:id/reporter",
        element: (<ProtectedRoute><DashboardLayout><ReporterPage /></DashboardLayout></ProtectedRoute>),
    },
    {
        path: "/cases/:id/reported",
        element: (<ProtectedRoute><DashboardLayout><ReportedPage /></DashboardLayout></ProtectedRoute>),
    },
    {
        path: "/cases/:id/complaint",
        element: (<ProtectedRoute><DashboardLayout><ComplaintPage /></DashboardLayout></ProtectedRoute>),
    },
    {
        path: "/cases/:id/chronology",
        element: (<ProtectedRoute><DashboardLayout><ChronologyPage /></DashboardLayout></ProtectedRoute>),
    },
    {
        path: "/cases/:id/verify",
        element: (<ProtectedRoute><DashboardLayout><VerifyPage /></DashboardLayout></ProtectedRoute>),
    },
    {
        path: "/cases/:id/complete",
        element: (<ProtectedRoute><DashboardLayout><CompletePage /></DashboardLayout></ProtectedRoute>),
    },
];
