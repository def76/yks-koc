import { lazy } from "react";
import { createBrowserRouter } from "react-router-dom";
import { RootLayout } from "@/layouts/RootLayout";
import { AuthLayout } from "@/layouts/AuthLayout";
import { ProtectedRoute } from "@/routes/ProtectedRoute";
import AnaSayfaPage from "@/pages/AnaSayfaPage";

const KocProgramiPage = lazy(() => import("@/pages/KocProgramiPage"));
const NetHesaplamaPage = lazy(() => import("@/pages/NetHesaplamaPage"));
const NetGecmisiPage = lazy(() => import("@/pages/NetGecmisiPage"));
const HedeflerimPage = lazy(() => import("@/pages/HedeflerimPage"));
const ProgramGecmisiPage = lazy(() => import("@/pages/ProgramGecmisiPage"));
const HizliIpuclariPage = lazy(() => import("@/pages/HizliIpuclariPage"));
const KonuDagilimiPage = lazy(() => import("@/pages/KonuDagilimiPage"));
const UniversitelerPage = lazy(() => import("@/pages/UniversitelerPage"));
const IstatistiklerPage = lazy(() => import("@/pages/IstatistiklerPage"));
const AraKarsilastirPage = lazy(() => import("@/pages/AraKarsilastirPage"));
const UniversiteYorumlariPage = lazy(() => import("@/pages/UniversiteYorumlariPage"));
const TercihListemPage = lazy(() => import("@/pages/TercihListemPage"));
const SayacPage = lazy(() => import("@/pages/SayacPage"));
const HesabimPage = lazy(() => import("@/pages/HesabimPage"));
const KayitBasariliPage = lazy(() => import("@/pages/KayitBasariliPage"));
const ForgotPasswordPage = lazy(() => import("@/pages/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("@/pages/ResetPasswordPage"));
const HakkimizdaPage = lazy(() => import("@/pages/HakkimizdaPage"));
const IletisimPage = lazy(() => import("@/pages/IletisimPage"));
const GizlilikPolitikasiPage = lazy(() => import("@/pages/GizlilikPolitikasiPage"));
const KullanimSartlariPage = lazy(() => import("@/pages/KullanimSartlariPage"));
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage"));

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { path: "/", element: <AnaSayfaPage /> },
      {
        path: "/koc-programi",
        element: (
          <ProtectedRoute>
            <KocProgramiPage />
          </ProtectedRoute>
        ),
      },
      { path: "/net-hesaplama", element: <NetHesaplamaPage /> },
      {
        path: "/net-gecmisi",
        element: (
          <ProtectedRoute>
            <NetGecmisiPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "/hedeflerim",
        element: (
          <ProtectedRoute>
            <HedeflerimPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "/program-gecmisi",
        element: (
          <ProtectedRoute>
            <ProgramGecmisiPage />
          </ProtectedRoute>
        ),
      },
      { path: "/hizli-ipuclari", element: <HizliIpuclariPage /> },
      { path: "/konu-dagilimi", element: <KonuDagilimiPage /> },
      { path: "/universiteler", element: <UniversitelerPage /> },
      { path: "/istatistikler", element: <IstatistiklerPage /> },
      { path: "/ara-karsilastir", element: <AraKarsilastirPage /> },
      { path: "/universite-yorumlari", element: <UniversiteYorumlariPage /> },
      { path: "/tercih-listem", element: <TercihListemPage /> },
      { path: "/sayac", element: <SayacPage /> },
      { path: "/hesabim", element: <HesabimPage /> },
      { path: "/kayit-basarili", element: <KayitBasariliPage /> },
      { path: "/hakkimizda", element: <HakkimizdaPage /> },
      { path: "/iletisim", element: <IletisimPage /> },
      { path: "/gizlilik-politikasi", element: <GizlilikPolitikasiPage /> },
      { path: "/kullanim-sartlari", element: <KullanimSartlariPage /> },
      {
        element: <AuthLayout />,
        children: [
          { path: "/sifre-sifirla-iste", element: <ForgotPasswordPage /> },
          { path: "/sifre-sifirla", element: <ResetPasswordPage /> },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
