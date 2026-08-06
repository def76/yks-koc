import { useLocation, useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { usePageTitle } from "@/hooks/usePageTitle";

export default function KayitBasariliPage() {
  usePageTitle("YKSPusulan | Kayıt Başarılı");
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { redirectTo?: string } | null)?.redirectTo ?? "/hesabim";

  return (
    <Card className="text-center">
      <div className="font-sora text-[20px] font-bold text-textPrimary">Hoş geldin! Hesabın oluşturuldu.</div>
      <div className="mt-2 text-[13px] leading-relaxed text-textSecondary">
        Artık netlerini girip kişisel çalışma programını oluşturabilirsin.
      </div>
      <Button variant="accent" className="mt-5" onClick={() => navigate(redirectTo, { replace: true })}>
        Devam Et
      </Button>
    </Card>
  );
}
