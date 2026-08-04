import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useProfileSettings } from "@/hooks/useProfileSettings";
import { useHedefler } from "@/features/hedefler/useHedefler";
import { useBadges } from "@/features/badges/useBadges";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { PasswordChangeForm } from "@/features/auth/PasswordChangeForm";
import { AvatarPicker } from "@/features/auth/AvatarPicker";
import { BadgePicker } from "@/features/badges/BadgePicker";

function fmtTarih(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("tr-TR", { day: "2-digit", month: "long", year: "numeric" });
}

function fmtDakika(dakika: number): string {
  const saat = Math.floor(dakika / 60);
  const dk = Math.round(dakika % 60);
  if (saat === 0) return `${dk} dk`;
  return `${saat}s ${String(dk).padStart(2, "0")}dk`;
}

const HIZLI_ERISIM = [
  { to: "/koc-programi", label: "Koç Programım", emoji: "📘" },
  { to: "/program-gecmisi", label: "Program Geçmişim", emoji: "📚" },
  { to: "/hedeflerim", label: "Hedeflerim", emoji: "🎯" },
  { to: "/net-gecmisi", label: "Deneme Analizim", emoji: "📝" },
  { to: "/tercih-listem", label: "Tercihlerim", emoji: "⭐" },
];

/**
 * FAZ 8.4 — "Hesabım" sayfasını daha dolu/premium hale getirir. Tamamen SUNUM: yeni bir
 * Supabase sorgusu/tablo YOK — `useAuth`/`useProfileSettings`/`useHedefler`/`useBadges`
 * zaten var olan hook'lar (Dashboard/Hedeflerim/Hesabım'da zaten kullanılıyorlardı).
 * `user.created_at`/`user.last_sign_in_at` Supabase Auth'un kendi kullanıcı satırında ZATEN
 * dolu geliyor — "üyelik tarihi"/"son giriş" için ayrı bir sorguya gerek yok.
 * "Aktif Program" istatistiği YALNIZCA aktif program var mı yok mu bilgisini yansıtır (0/1) —
 * tüm program geçmişinin gerçek sayısı `studyProgramService.getAllPrograms` gerektirir, bu
 * sayfaya YENİ bir sorgu eklememek için bilerek kullanılmadı (bkz. FAZ 8.4 raporu).
 * `AvatarPicker`/`BadgePicker` hiç DEĞİŞMEDİ — sadece etraflarına bağlam eklendi.
 */
export function AccountDetails() {
  const { user, signOut } = useAuth();
  const { profile, updateSetting } = useProfileSettings();
  const { streak, sessions } = useHedefler();
  const { earnedBadges, selectedBadge } = useBadges();
  const [showPasswordForm, setShowPasswordForm] = useState(false);

  // İsim artık her tuş vuruşunda değil, "Kaydet" butonuna basılınca kaydediliyor —
  // taslak `profile.display_name` yüklendiğinde/değiştiğinde senkronlanır.
  const [isimTaslak, setIsimTaslak] = useState(profile?.display_name ?? "");
  useEffect(() => {
    setIsimTaslak(profile?.display_name ?? "");
  }, [profile?.display_name]);
  const isimDegisti = isimTaslak !== (profile?.display_name ?? "");

  function isimKaydet() {
    updateSetting({ display_name: isimTaslak.trim() === "" ? null : isimTaslak.trim() });
  }

  const toplamDakika = sessions.reduce((sum, s) => sum + (s.duration_minutes ?? 0), 0);

  return (
    <div className="flex flex-col gap-3.5">
      {/* 1) Profil kartı — isim/e-posta/üyelik tarihi/seçili rozet + mevcut avatar seçici */}
      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-border pb-3.5 text-[12px] text-textSecondary">
          <span className="text-[14px] font-bold text-textPrimary">{profile?.display_name || "İsimsiz Öğrenci"}</span>
          <span>· {user?.email}</span>
          <span>· Üye: {fmtTarih(user?.created_at)}</span>
          {selectedBadge && (
            <span className="flex items-center gap-1 rounded-full border border-borderStrong bg-cardRaised px-2 py-0.5 font-semibold text-textSecondary">
              {selectedBadge.icon} {selectedBadge.label}
            </span>
          )}
        </div>
        <AvatarPicker />
      </Card>

      {/* 2) 4'lü istatistik kartları — mobilde 2x2, desktop'ta 4 sütun */}
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Card className="text-center">
          <div className="text-[10.5px] font-semibold text-textMuted">🔥 Güncel Seri</div>
          <div className="mt-1 font-mono text-[19px] font-bold text-accent">{streak}</div>
        </Card>
        <Card className="text-center">
          <div className="text-[10.5px] font-semibold text-textMuted">📚 Toplam Dakika</div>
          <div className="mt-1 font-mono text-[19px] font-bold text-accent">{fmtDakika(toplamDakika)}</div>
        </Card>
        <Card className="text-center">
          <div className="text-[10.5px] font-semibold text-textMuted">🏅 Kazanılan Rozet</div>
          <div className="mt-1 font-mono text-[19px] font-bold text-accent">{earnedBadges.length}</div>
        </Card>
        <Card className="text-center">
          <div className="text-[10.5px] font-semibold text-textMuted">📋 Aktif Program</div>
          <div className="mt-1 font-mono text-[19px] font-bold text-accent">{profile ? 1 : 0}</div>
        </Card>
      </div>

      <Card>
        <div className="flex items-end gap-2">
          <TextField label="İsmin" type="text" value={isimTaslak} onChange={setIsimTaslak} width={220} mono={false} />
          <Button variant="accent" onClick={isimKaydet} disabled={!isimDegisti} className="!px-4 !py-2 !text-xs">
            Kaydet
          </Button>
        </div>
      </Card>

      <Card>
        <BadgePicker />
      </Card>

      {/* 3) Hesap bilgisi kartı — e-posta/üyelik tarihi/hesap durumu/son giriş */}
      <Card>
        <div className="mb-2.5 text-[13px] font-semibold text-textPrimary">Hesap Bilgisi</div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-[12px] text-textSecondary sm:grid-cols-4">
          <div>
            E-posta
            <div className="truncate font-mono text-[11.5px] font-semibold text-textPrimary">{user?.email ?? "—"}</div>
          </div>
          <div>
            Üyelik tarihi
            <div className="font-mono text-[11.5px] font-semibold text-textPrimary">{fmtTarih(user?.created_at)}</div>
          </div>
          <div>
            Hesap durumu
            <div className="font-mono text-[11.5px] font-semibold text-positive">Aktif</div>
          </div>
          <div>
            Son giriş
            <div className="font-mono text-[11.5px] font-semibold text-textPrimary">{fmtTarih(user?.last_sign_in_at)}</div>
          </div>
        </div>
        <div className="my-3.5 border-t border-border" />
        <div className="mb-3.5 text-xs leading-relaxed text-textSecondary">
          Netlerin, tercih listen ve çalışma programın bu hesaba kaydediliyor. Başka bir cihazda aynı hesapla giriş yapıp kaldığın yerden
          devam edebilirsin.
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => setShowPasswordForm((v) => !v)} className="px-4 py-2 text-xs">
            {showPasswordForm ? "Kapat" : "Şifreyi Değiştir"}
          </Button>
          <Button variant="danger" onClick={() => signOut()} className="px-4 py-2 text-xs">
            Çıkış Yap
          </Button>
        </div>
      </Card>
      {showPasswordForm && (
        <Card>
          <PasswordChangeForm />
        </Card>
      )}

      {/* 5) Hızlı Erişim */}
      <Card>
        <div className="mb-2.5 text-[13px] font-semibold text-textPrimary">⚡ Hızlı Erişim</div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {HIZLI_ERISIM.map((a) => (
            <Link key={a.to} to={a.to}>
              <Button variant="ghost" className="w-full !px-2 text-[12px]">
                {a.emoji} {a.label}
              </Button>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
