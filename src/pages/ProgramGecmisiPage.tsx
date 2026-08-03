import { useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { useProgramGecmisi } from "@/features/program-gecmisi/useProgramGecmisi";
import { ProgramGecmisiKarti } from "@/features/program-gecmisi/ProgramGecmisiKarti";
import { ProgramDetayModal } from "@/features/program-gecmisi/ProgramDetayModal";
import {
  programlariFiltreleVeSirala,
  type ProgramGecmisiFiltre,
  type ProgramGecmisiSiralama,
} from "@/utils/programGecmisiYardimci";

const FILTRE_SEKMELERI: { deger: ProgramGecmisiFiltre; etiket: string }[] = [
  { deger: "hepsi", etiket: "Hepsi" },
  { deger: "aktif", etiket: "Aktif" },
  { deger: "arsivlendi", etiket: "Arşiv" },
];

const SIRALAMA_SECENEKLERI: { deger: ProgramGecmisiSiralama; etiket: string }[] = [
  { deger: "en-yeni", etiket: "En Yeni" },
  { deger: "en-eski", etiket: "En Eski" },
  { deger: "az", etiket: "Alfabetik A-Z" },
  { deger: "za", etiket: "Alfabetik Z-A" },
];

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

  // FAZ 7.3 — arama/filtre/sıralama tamamen bellekte (bkz. utils/programGecmisiYardimci.ts) —
  // `programlar` zaten `getAllPrograms` ile tek seferde çekilmiş, burada yeni bir sorgu YOK.
  const [arama, setArama] = useState("");
  const [filtre, setFiltre] = useState<ProgramGecmisiFiltre>("hepsi");
  const [siralama, setSiralama] = useState<ProgramGecmisiSiralama>("en-yeni");
  const gosterilenProgramlar = useMemo(
    () => programlariFiltreleVeSirala(programlar, arama, filtre, siralama),
    [programlar, arama, filtre, siralama]
  );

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
        <>
          <Card className="mb-3.5">
            <input
              type="text"
              value={arama}
              onChange={(e) => setArama(e.target.value)}
              placeholder="Program adına göre ara…"
              className="block w-full rounded-input border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2 text-[13px] text-textPrimary"
            />
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {FILTRE_SEKMELERI.map((f) => (
                <button
                  key={f.deger}
                  type="button"
                  onClick={() => setFiltre(f.deger)}
                  className={`rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${
                    filtre === f.deger ? "bg-accent text-accentText" : "border-[1.5px] border-borderStrong text-textSecondary"
                  }`}
                >
                  {f.etiket}
                </button>
              ))}
              <select
                value={siralama}
                onChange={(e) => setSiralama(e.target.value as ProgramGecmisiSiralama)}
                className="ml-auto rounded-full border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-1 text-[10.5px] font-semibold text-textSecondary"
              >
                {SIRALAMA_SECENEKLERI.map((s) => (
                  <option key={s.deger} value={s.deger}>
                    {s.etiket}
                  </option>
                ))}
              </select>
            </div>
          </Card>

          {gosterilenProgramlar.length === 0 ? (
            <Card className="text-center text-[13px] text-textMuted">Aramanla eşleşen bir program bulunamadı.</Card>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {gosterilenProgramlar.map((agac) => (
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
        </>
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
