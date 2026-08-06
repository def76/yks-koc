import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/Card";
import { useAuth } from "@/hooks/useAuth";
import { LoginForm } from "@/features/auth/LoginForm";
import { RegisterForm } from "@/features/auth/RegisterForm";
import { GoogleAuthButton } from "@/features/auth/GoogleAuthButton";
import { AccountDetails } from "@/features/auth/AccountDetails";
import { usePageTitle } from "@/hooks/usePageTitle";

export default function HesabimPage() {
  usePageTitle("YKSPusulan | Hesabım");
  const { user, loading } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const location = useLocation();
  const navigate = useNavigate();
  const redirectTo = (location.state as { redirectTo?: string } | null)?.redirectTo ?? null;

  useEffect(() => {
    if (user && redirectTo) navigate(redirectTo, { replace: true });
  }, [user, redirectTo, navigate]);

  if (loading) return null;
  if (user) return <AccountDetails />;

  return (
    <Card>
      <div className="mb-4 text-center">
        <div className="font-sora text-[19px] font-bold text-textPrimary">
          {mode === "login" ? (
            <>
              YKS<span className="text-accent">Pusulan</span>'a Hoş Geldin
            </>
          ) : (
            <>
              YKS<span className="text-accent">Pusulan</span>'a Katıl
            </>
          )}
        </div>
        <div className="mt-1 text-[12.5px] text-textSecondary">
          {mode === "login" ? "YKS yolculuğunu planlamaya hemen başla." : "Kişisel çalışma planını oluştur ve hedeflerine daha sistemli hazırlan."}
        </div>
      </div>

      {redirectTo && (
        <div className="mb-3.5 rounded-lg border border-accent bg-cardRaised px-3 py-2.5 text-[12px] leading-relaxed text-textSecondary">
          Devam etmek için giriş yap ya da kayıt ol — netlerin ve çalışma programın hesabına kaydedilir.
        </div>
      )}
      <div className="mb-4 flex gap-2">
        <button
          onClick={() => setMode("login")}
          className={`flex-1 rounded-full border-[1.5px] py-2 text-xs font-semibold transition-colors ${mode === "login" ? "border-accent bg-accent text-accentText" : "border-transparent text-textSecondary hover:bg-cardRaised"}`}
        >
          Giriş Yap
        </button>
        <button
          onClick={() => setMode("register")}
          className={`flex-1 rounded-full border-[1.5px] py-2 text-xs font-semibold transition-colors ${mode === "register" ? "border-accent bg-accent text-accentText" : "border-transparent text-textSecondary hover:bg-cardRaised"}`}
        >
          Kayıt Ol
        </button>
      </div>

      {mode === "login" ? <LoginForm /> : <RegisterForm redirectTo={redirectTo} />}

      {mode === "login" && (
        <div className="mt-2.5 text-right">
          <Link to="/sifre-sifirla-iste" className="text-xs text-textSecondary underline">
            Şifreni mi unuttun?
          </Link>
        </div>
      )}

      <div className="my-3.5 flex items-center gap-2.5 text-[11px] text-textMuted">
        <div className="h-px flex-1 bg-border" />
        veya
        <div className="h-px flex-1 bg-border" />
      </div>

      <GoogleAuthButton />

      <div className="mt-3.5 text-[11.5px] leading-relaxed text-textMuted">
        Giriş yaptığında netlerin, tercih listen ve çalışma programın bu hesaba kaydedilir; başka bir cihazdan aynı hesapla giriş yapınca
        kaldığın yerden devam edebilirsin.
      </div>
    </Card>
  );
}
