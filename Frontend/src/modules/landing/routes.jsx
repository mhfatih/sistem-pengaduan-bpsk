import { lazy } from "react";
const LandingPage = lazy(() => import("./pages/LandingPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const HowItWorksPage = lazy(() => import("./pages/HowItWorksPage"));
const ServicesPage = lazy(() => import("./pages/ServicesPage"));
const PrivacyPage = lazy(() => import("./pages/PrivacyPage"));

export const landingRoutes = [
    {
        path: "/",
        element: <LandingPage />,
    },
    {
        path: "/tentang",
        element: <AboutPage />,
    },
    {
        path: "/cara-kerja",
        element: <HowItWorksPage />,
    },
    {
        path: "/layanan",
        element: <ServicesPage />,
    },
    {
        path: "/kebijakan-privasi",
        element: <PrivacyPage />,
    },
];
