import Main from "./pages/MainPage";
import ProtectedRoute from "../auth/components/ProtectedRoute";
import DashboardLayout from "../dashboard/components/DashboardLayout";

export const moduleRoutes = [
    {
        path: "/modules",
        element: (<ProtectedRoute><DashboardLayout><Main /></DashboardLayout></ProtectedRoute>),
    },
];
