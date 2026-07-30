import { Link } from "react-router-dom";
import { FOOTER_GROUPS } from "@/constants/footerContent";

export function Footer() {
  return (
    <footer className="mt-10 border-t border-border bg-card">
      <div className="mx-auto max-w-shell px-8 py-10">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {FOOTER_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="mb-3 text-[12.5px] font-bold text-textPrimary">{group.title}</div>
              <div className="space-y-2">
                {group.links.map((link) => (
                  <Link key={link.to} to={link.to} className="block text-[12.5px] text-textSecondary hover:text-textPrimary">
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-8 border-t border-border pt-5 text-center text-[11.5px] text-textMuted">
          © {new Date().getFullYear()} YKS Koçu. Tüm hakları saklıdır.
        </div>
      </div>
    </footer>
  );
}
