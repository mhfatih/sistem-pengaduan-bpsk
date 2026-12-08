import { lazy } from "react";
const ChatbotPage = lazy(() => import("./pages/ChatbotPage"));
import ProtectedRoute from "../auth/components/ProtectedRoute";
import DashboardLayout from "../dashboard/components/DashboardLayout";

export const chatbotRoutes = [
    {
        path: "/chatbot",
        element: (<ProtectedRoute requiredPermission="chatbot.read"><DashboardLayout><ChatbotPage /></DashboardLayout></ProtectedRoute>),
    },
];
