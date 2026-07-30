import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";

export default function NotFoundPage() {
  return (
    <div className="py-16 text-center">
      <div className="mb-2 font-sora text-2xl font-bold text-textPrimary">404</div>
      <div className="mb-5 text-sm text-textSecondary">Aradığın sayfa bulunamadı.</div>
      <Link to="/">
        <Button variant="accent">Anasayfaya Dön</Button>
      </Link>
    </div>
  );
}
