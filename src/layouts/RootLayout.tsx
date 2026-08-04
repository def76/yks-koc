import { Suspense } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { NavBar } from "@/components/layout/NavBar";
import { Footer } from "@/components/layout/Footer";
import { BackgroundDecor } from "@/components/layout/BackgroundDecor";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Avatar } from "@/components/ui/Avatar";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import { useProfileSettings } from "@/hooks/useProfileSettings";
import { useBadges } from "@/features/badges/useBadges";

function PageFallback() {
  return <div className="py-20 text-center text-sm text-textMuted">YKSPusulan yükleniyor…</div>;
}

export function RootLayout() {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const { profile } = useProfileSettings();
  const { selectedBadge } = useBadges();
  const location = useLocation();

  return (
    <div className="relative flex min-h-screen flex-col font-sans text-textPrimary transition-colors">
      <BackgroundDecor theme={theme} />
      <div className="border-b border-border">
        <div className="mx-auto flex max-w-shell flex-wrap items-center justify-between gap-5 px-8 py-[18px]">
          <div className="flex items-center gap-3">
            {user && (
              <div className="flex flex-col items-center gap-1">
                <Avatar avatarUrl={profile?.avatar_url} avatarEmoji={profile?.avatar_emoji} size={40} />
                {selectedBadge && (
                  <span
                    title={selectedBadge.label}
                    className="flex items-center gap-1 rounded-full border border-borderStrong bg-cardRaised px-1.5 py-0.5 text-[10px] text-textSecondary"
                  >
                    <span>{selectedBadge.icon}</span>
                  </span>
                )}
              </div>
            )}
            <div>
              <div className="mb-1 font-sora text-[15px] font-bold tracking-tight text-textPrimary">
                YKS<span className="text-accent">Pusulan</span>
              </div>
              <div className="font-sora text-[22px] font-bold tracking-tight text-textPrimary">Netlerini gir, yol haritanı gör</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3.5">
            <NavBar />
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-content flex-1 px-6 py-8">
        <Suspense fallback={<PageFallback />}>
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }}
              exit={{ opacity: 0, y: -10, transition: { duration: 0.15 } }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </Suspense>
      </div>

      <Footer />
    </div>
  );
}
