import { lazy } from "react";
const Login = lazy(() => import("./pages/Login.jsx"));
const Register = lazy(() => import("./pages/Register.jsx"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword.jsx"));
const ResetPassword = lazy(() => import("./pages/ResetPassword.jsx"));
const VerifyOtp = lazy(() => import("./pages/VerifyOtp.jsx"));
import GuestOnlyRoute from "./components/GuestOnlyRoute";

export const authRoutes = [
  {
    path: "/login",
    element: (<GuestOnlyRoute><Login /></GuestOnlyRoute>),
  },
  {
    path: "/register",
    element: (<GuestOnlyRoute><Register /></GuestOnlyRoute>),
  },
  {
    path: "/forgot-password",
    element: (<GuestOnlyRoute><ForgotPassword /></GuestOnlyRoute>),
  },
  {
    path: "/reset-password",
    element: (<GuestOnlyRoute><ResetPassword /></GuestOnlyRoute>),
  },
  {
    path: "/verify-otp",
    element: (<GuestOnlyRoute><VerifyOtp /></GuestOnlyRoute>),
  },
];
