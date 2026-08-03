import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

interface NavLeaf {
  to: string;
  label: string;
}

interface NavGroup {
  kind: "group";
  icon: string;
  label: string;
  items: NavLeaf[];
}

interface NavLink_ {
  kind: "link";
  icon: string;
  label: string;
  to: string;
}

type NavEntry = NavGroup | NavLink_;

const NAV_STRUCTURE: NavEntry[] = [
  { kind: "link", icon: "🏠", label: "Anasayfa", to: "/" },
  {
    kind: "group",
    icon: "🎯",
    label: "Puanım & Programım",
    items: [
      { to: "/net-hesaplama", label: "Net Hesaplama" },
      { to: "/koc-programi", label: "Koç Programı" },
      { to: "/program-gecmisi", label: "Program Geçmişim" },
      { to: "/hedeflerim", label: "Hedeflerim" },
      { to: "/sayac", label: "Sayaç" },
    ],
  },
  {
    kind: "group",
    icon: "📊",
    label: "Sınav Analizi",
    items: [
      { to: "/net-gecmisi", label: "Deneme Analizcim" },
      { to: "/konu-dagilimi", label: "Konu Dağılımı" },
      { to: "/hizli-ipuclari", label: "Hızlı İpuçları" },
    ],
  },
  {
    kind: "group",
    icon: "🏫",
    label: "Üniversite Araştır",
    items: [
      { to: "/istatistikler", label: "İstatistikler" },
      { to: "/ara-karsilastir", label: "Ara & Karşılaştır" },
    ],
  },
  {
    kind: "group",
    icon: "⭐",
    label: "Tercihlerim",
    items: [
      { to: "/universiteler", label: "Tercih Simülasyonu" },
      { to: "/universite-yorumlari", label: "Üniversite Yorumları" },
      { to: "/tercih-listem", label: "Tercih Listem" },
    ],
  },
  { kind: "link", icon: "👤", label: "Hesabım", to: "/hesabim" },
];

const pillClass = (isActive: boolean) =>
  `relative rounded-full px-3.5 py-2 font-sans text-[12.5px] font-semibold transition-colors ${
    isActive ? "text-accentText" : "text-textSecondary"
  }`;

export function NavBar() {
  const location = useLocation();
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setOpenGroup(null);
  }, [location.pathname]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpenGroup(null);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  return (
    <nav ref={rootRef} className="flex flex-wrap gap-1">
      {NAV_STRUCTURE.map((entry) => {
        if (entry.kind === "link") {
          return (
            <NavLink key={entry.to} to={entry.to} end={entry.to === "/"} className={({ isActive }) => pillClass(isActive)}>
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-pill"
                      className="absolute inset-0 rounded-full bg-accent"
                      transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                    />
                  )}
                  <span className="relative z-10">
                    {entry.icon} {entry.label}
                  </span>
                </>
              )}
            </NavLink>
          );
        }

        const isGroupActive = entry.items.some((item) => location.pathname === item.to);
        const isOpen = openGroup === entry.label;

        return (
          <div key={entry.label} className="relative">
            <button
              type="button"
              onClick={() => setOpenGroup(isOpen ? null : entry.label)}
              className={pillClass(isGroupActive)}
            >
              {isGroupActive && (
                <motion.span
                  layoutId="nav-active-pill"
                  className="absolute inset-0 rounded-full bg-accent"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                />
              )}
              <span className="relative z-10">
                {entry.icon} {entry.label} <span className="text-[9px]">{isOpen ? "▲" : "▼"}</span>
              </span>
            </button>

            <AnimatePresence>
              {isOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.12 }}
                  className="absolute left-0 top-full z-20 mt-1.5 min-w-[190px] rounded-xl border border-borderStrong bg-card p-1.5 shadow-lg"
                >
                  {entry.items.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) =>
                        `block rounded-lg px-3 py-2 font-sans text-[12.5px] font-semibold transition-colors ${
                          isActive ? "bg-accent text-accentText" : "text-textSecondary hover:bg-cardRaised"
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </nav>
  );
}
