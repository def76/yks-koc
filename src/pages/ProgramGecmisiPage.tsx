import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { useProgramGecmisi } from "@/features/program-gecmisi/useProgramGecmisi";
import { ProgramGecmisiKarti } from "@/features/program-gecmisi/ProgramGecmisiKarti";
import { ProgramDetayModal } from "@/features/program-gecmisi/ProgramDetayModal";

/**
 * FAZ 6.2 — "Program Geçmişim": kullanıcının tüm `study_programs` kayıtlarını (aktif +
 * arşiv) listeler. Dashboard/Hedeflerim/Koç Programı'nın okuduğu aktif-program akışına
 * DOKUNMAZ — ayrı çalışan, kendi verisini kendi çeken bağımsız bir ekran.
 */
export default function ProgramGecmisiPage() {
  const { loaded, isLoggedIn, programlar, islemSurenProgramId, handleAc, handleArsivle, handleSil, handleKopyala, handleAdDegistir, handleNotKaydet } =
    useProgramGecmisi();
  const [detayProgramId, setDetayProgramId] = useState<string | null>(null);
  const detayAgac = programlar.find((a) => a.program.id === detayProgramId) ?? null;

  if (!loaded) {
    return <Card className="text-center text-[13px] text-textMuted">Yükleniyor…</Card>;
  }

  if (!isLoggedIn) {
    return (
      <Card className="text-center text-[13px] leading-relaxed text-textSecondary">
        Program geçmişini görebilmek için giriş yapmalısın — programların kalıcı olarak hesabına kaydediliyor.
      </Card>
    );
  }

  return (
    <div>
      <div className="mb-4 text-center">
        <div className="font-sora text-[22px] font-bold text-textPrimary">📚 Program Geçmişim</div>
        <div className="mt-1.5 text-[13px] text-textSecondary">Oluşturduğun tüm programlar burada — istediğini tekrar aç, arşivle, kopyala ya da sil.</div>
      </div>

      {programlar.length === 0 ? (
        <Card className="text-center text-[13px] text-textMuted">Henüz bir program oluşturmadın.</Card>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {programlar.map((agac) => (
            <ProgramGecmisiKarti
              key={agac.program.id}
              agac={agac}
              islemSuruyor={islemSurenProgramId === agac.program.id}
              onAc={() => handleAc(agac.program.id)}
              onArsivle={() => handleArsivle(agac.program.id)}
              onSil={() => handleSil(agac.program.id)}
              onKopyala={() => handleKopyala(agac.program.id)}
              onDetay={() => setDetayProgramId(agac.program.id)}
              onAdDegistir={(yeniAd) => handleAdDegistir(agac.program.id, yeniAd)}
            />
          ))}
        </div>
      )}

      {detayAgac && (
        <ProgramDetayModal
          agac={detayAgac}
          onKapat={() => setDetayProgramId(null)}
          onNotlarKaydet={(notes) => handleNotKaydet(detayAgac.program.id, notes)}
        />
      )}
    </div>
  );
}
