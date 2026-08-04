import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { usePageTitle } from "@/hooks/usePageTitle";

export default function NotFoundPage() {
  usePageTitle("YKSPusulan | Sayfa Bulunamadı");

  return (
    <div className="py-16 text-center">
      <div className="mb-2 font-mono text-[11px] uppercase tracking-[2px] text-textMuted">404</div>
      <div className="mb-2 font-sora text-2xl font-bold text-textPrimary">Sayfa Bulunamadı</div>
      <div className="mb-5 text-sm text-textSecondary">Aradığın sayfa bulunamadı.</div>
      <Link to="/">
        <Button variant="accent">Ana Sayfaya Dön</Button>
      </Link>
    </div>
  );
}
