import { Link } from "react-router-dom";
import { FOOTER_GROUPS, type FooterLink } from "@/constants/footerContent";
import { Logo } from "@/components/ui/Logo";

const KURUMSAL_LINKLER: FooterLink[] = [
  { to: "/gizlilik-politikasi", label: "Gizlilik Politikası" },
  { to: "/kullanim-sartlari", label: "Kullanım Şartları" },
  { to: "/iletisim", label: "İletişim" },
  { to: "/hakkimizda", label: "Hakkımızda" },
];

export function Footer() {
  return (
    <footer className="mt-10 border-t border-border bg-card">
      <div className="mx-auto max-w-shell px-8 py-10">
        <div className="mb-8 flex flex-col items-center sm:items-start">
          <Logo size={24} />
          <div className="mt-1 text-[12px] text-textSecondary">Hedefine Giden En Akıllı Yol</div>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {FOOTER_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="mb-3 text-[12.5px] font-bold text-textPrimary">{group.title}</div>
              <div className="space-y-2">
                {group.links.map((link) => (
                  <Link
                    key={`${link.to}-${link.label}`}
                    to={link.to}
                    className="block text-[12.5px] text-textSecondary transition-colors hover:text-accent"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-center gap-3 border-t border-border pt-5 sm:flex-row sm:justify-between">
          <div className="text-[11.5px] text-textMuted">© {new Date().getFullYear()} YKSPusulan. Tüm hakları saklıdır.</div>
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-[11px] text-textMuted">
            {KURUMSAL_LINKLER.map((link) => (
              <Link key={link.to} to={link.to} className="transition-colors hover:text-accent">
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
