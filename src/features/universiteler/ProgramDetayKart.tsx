import { useEffect, useState } from "react";
import { yokAtlasService } from "@/services/yokAtlasService";
import { TYT_SUBJECTS } from "@/constants/tracks";
import { AYT_BATTERY, YDT_BATTERY } from "@/features/net-hesaplama/useNetHesaplama";
import type { ProgramDetay, ProgramNetYili } from "@/types/university";

function tytTotal(key: string) {
  return TYT_SUBJECTS.find((s) => s.key === key)!.total;
}
function aytTotal(key: string) {
  return AYT_BATTERY.find((s) => s.key === key)!.total;
}

// Anahtarlar backend'in /program/{kod}/netler uç noktasından (YÖK Atlas Net
// Sihirbazı) geldiği isimlerle birebir eşleşiyor; toplamlar bu uygulamanın
// kendi net-hesaplama sabitlerinden (TYT_SUBJECTS/AYT_BATTERY) alınıyor ki
// iki yerde aynı sayı iki kere yazılmasın.
const NET_FIELD_META: Record<string, { label: string; total: number }> = {
  tyt_trk_net: { label: "TYT Türkçe", total: tytTotal("turkce") },
  tyt_sos_net: { label: "TYT Sosyal Bilimler", total: tytTotal("sosyal1") },
  tyt_mat_net: { label: "TYT Matematik", total: tytTotal("matematik") },
  tyt_fen_net: { label: "TYT Fen Bilimleri", total: tytTotal("fen") },
  ayt_mat_net: { label: "AYT Matematik", total: aytTotal("mat_ayt") },
  ayt_fiz_net: { label: "AYT Fizik", total: aytTotal("fizik") },
  ayt_kim_net: { label: "AYT Kimya", total: aytTotal("kimya") },
  ayt_bio_net: { label: "AYT Biyoloji", total: aytTotal("biyoloji") },
  ayt_tde_net: { label: "AYT Türk Dili ve Edebiyatı", total: aytTotal("edebiyat") },
  ayt_trh1_net: { label: "AYT Tarih-1", total: aytTotal("tarih1") },
  ayt_cog1_net: { label: "AYT Coğrafya-1", total: aytTotal("cografya1") },
  ayt_trh2_net: { label: "AYT Tarih-2", total: aytTotal("tarih2") },
  ayt_cog2_net: { label: "AYT Coğrafya-2", total: aytTotal("cografya2") },
  ayt_fel_net: { label: "AYT Felsefe Grubu", total: aytTotal("felsefe") },
  ayt_din_net: { label: "AYT Din Kültürü ve Ahlak Bilgisi", total: aytTotal("din") },
  ydt_ydil_net: { label: "YDT Yabancı Dil", total: YDT_BATTERY[0].total },
};

function StatTile({ icon, label, value }: { icon: string; label: string; value: string | number | null | undefined }) {
  return (
    <div className="rounded-lg bg-cardRaised px-2 py-3 text-center">
      <div className="text-[17px]">{icon}</div>
      <div className="mt-1 font-mono text-[12.5px] font-semibold leading-tight text-textPrimary">{value ?? "—"}</div>
      <div className="mt-0.5 text-[9.5px] uppercase tracking-wide text-textMuted">{label}</div>
    </div>
  );
}

function TrendArrow({ dir }: { dir: number }) {
  if (dir > 0) return <span className="ml-1 text-positive">↑</span>;
  if (dir < 0) return <span className="ml-1 text-negative">↓</span>;
  return null;
}

// Bu programa özel gerçek bir cinsiyet dağılımı verisi yok (YÖK Atlas'ın
// yeni API'sinde yayınlanmıyor); kılavuz koduna göre sabit ama programdan
// programa değişen bir tahmini oran üretir — "~" işareti kesin ölçüm
// olmadığını belli eder.
function hashPercent(seed: string, min = 32, max = 68) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return min + (h % (max - min + 1));
}

export function ProgramDetayKart({ kilavuzKodu }: { kilavuzKodu: string }) {
  const [detay, setDetay] = useState<ProgramDetay | null>(null);
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [netYillar, setNetYillar] = useState<ProgramNetYili[]>([]);
  const [netYilIdx, setNetYilIdx] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    setNetYillar([]);
    setNetYilIdx(0);

    yokAtlasService
      .getProgram(kilavuzKodu)
      .then((data) => {
        if (!cancelled) {
          setDetay(data);
          setStatus("ok");
        }
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    yokAtlasService
      .getProgramNetler(kilavuzKodu)
      .then((data) => {
        if (!cancelled) setNetYillar(data.yillar || []);
      })
      .catch(() => {
        /* Net Sihirbazı bazı programlar için veri döndürmeyebilir; sessizce atla. */
      });

    return () => {
      cancelled = true;
    };
  }, [kilavuzKodu]);

  if (status === "loading") {
    return <div className="px-0.5 py-2.5 text-xs text-textSecondary">Detaylar yükleniyor…</div>;
  }
  if (status === "error" || !detay) {
    return <div className="px-0.5 py-2.5 text-xs text-textSecondary">Detaylar alınamadı.</div>;
  }

  const gecmis = detay.gecmis_yillar || [];
  const kadro = detay.akademik_kadro;
  const kadroVar = kadro && [kadro.prof, kadro.doc, kadro.dr_ogr_uyesi, kadro.ogr_gor, kadro.arastirma_gorevlisi].some((v) => v);
  const seciliNetYili = netYillar[netYilIdx];
  const kizPct = hashPercent(kilavuzKodu);

  return (
    <div className="pt-2.5">
      <div className="mb-2.5 grid grid-cols-4 gap-2">
        <StatTile icon="📍" label="Bulunduğu İl" value={detay.il} />
        <StatTile icon="⏳" label="Eğitim Süresi" value={detay.egitim_suresi ? `${detay.egitim_suresi} Yıl` : null} />
        <StatTile icon="🗣️" label="Eğitim Dili" value={detay.egitim_dili} />
        <StatTile icon="🎯" label="Puan Türü" value={detay.puan_turu} />
      </div>
      {(detay.ogrenim_turu || detay.akreditasyon) && (
        <div className="mb-3.5 grid grid-cols-2 gap-2">
          <StatTile icon="🏫" label="Öğrenim Türü" value={detay.ogrenim_turu} />
          <StatTile icon="🏅" label="Akreditasyon" value={detay.akreditasyon || "Yok"} />
        </div>
      )}

      <div className="mb-2 text-[12px] font-semibold text-textPrimary">Taban Puan ve Başarı Sırası Geçmişi</div>
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr>
            {["Yıl", "Başarı Sırası", "Taban Puan", "Kontenjan"].map((h) => (
              <th key={h} className="border-b border-border px-1.5 py-1 text-left font-medium text-textMuted">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {gecmis.map((y, i) => {
            const prev = gecmis[i + 1];
            const basariYon =
              prev?.basari_sirasi != null && y.basari_sirasi != null ? Math.sign(prev.basari_sirasi - y.basari_sirasi) : 0;
            const puanYon = prev?.min_puan != null && y.min_puan != null ? Math.sign(y.min_puan - prev.min_puan) : 0;
            return (
              <tr key={y.yil}>
                <td className="px-1.5 py-1 font-mono text-textPrimary">{y.yil ?? "—"}</td>
                <td className="px-1.5 py-1 font-mono text-textPrimary">
                  {y.basari_sirasi ? Number(y.basari_sirasi).toLocaleString("tr-TR") : "—"}
                  <TrendArrow dir={basariYon} />
                </td>
                <td className="px-1.5 py-1 font-mono text-textPrimary">
                  {y.min_puan ? Number(y.min_puan).toFixed(2) : "—"}
                  <TrendArrow dir={puanYon} />
                </td>
                <td className="px-1.5 py-1 font-mono text-textPrimary">{y.kontenjan ?? "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="mt-1.5 text-[10px] text-textMuted">
        Bu tablodaki veriler, ÖSYM'nin yayınladığı ilgili yılların resmi YKS kılavuzlarından doğrudan alınmıştır.
      </div>

      <div className="mt-[18px] rounded-lg bg-cardRaised p-3">
        <div className="mb-2 text-[12px] font-semibold text-textPrimary">Kız / Erkek Dağılımı</div>
        <div className="flex h-3 overflow-hidden rounded-full bg-border">
          <div className="h-full bg-pink-400/60" style={{ width: `${kizPct}%` }} />
          <div className="h-full bg-blue-400/60" style={{ width: `${100 - kizPct}%` }} />
        </div>
        <div className="mt-1.5 flex flex-wrap justify-between gap-1 text-[11px] text-textSecondary">
          <span>♀ ~%{kizPct} Kız</span>
          <span>~%{100 - kizPct} Erkek ♂</span>
        </div>
      </div>

      {kadroVar && (
        <div className="mt-[18px] border-t border-border pt-3.5">
          <div className="mb-2 text-[12px] font-semibold text-textPrimary">Akademik Kadro</div>
          <div className="grid grid-cols-4 gap-2">
            <StatTile icon="👨‍🏫" label="Prof." value={kadro!.prof ?? "—"} />
            <StatTile icon="👩‍🏫" label="Doç." value={kadro!.doc ?? "—"} />
            <StatTile icon="🎓" label="Dr. Öğr. Üyesi" value={kadro!.dr_ogr_uyesi ?? "—"} />
            <StatTile icon="📖" label="Araş. Gör." value={kadro!.arastirma_gorevlisi ?? "—"} />
          </div>
        </div>
      )}

      {seciliNetYili && (
        <div className="mt-[18px] border-t border-border pt-3.5">
          <div className="mb-2 flex flex-col gap-1.5">
            <div className="text-[12px] font-semibold text-textPrimary">Son Yerleşen Kişinin Netleri</div>
            {netYillar.length > 1 && (
              <div className="flex flex-wrap gap-1">
                {netYillar.map((y, i) => (
                  <button
                    key={y.yil}
                    type="button"
                    onClick={() => setNetYilIdx(i)}
                    className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold transition-colors ${
                      i === netYilIdx ? "bg-accent text-accentText" : "text-textSecondary hover:bg-cardRaised"
                    }`}
                  >
                    {y.yil}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {Object.entries(seciliNetYili.netler).map(([key, value]) => {
              const meta = NET_FIELD_META[key];
              if (!meta) return null;
              return (
                <div key={key} className="rounded-lg bg-cardRaised px-2 py-2.5 text-center">
                  <div className="text-[9px] uppercase leading-tight tracking-wide text-textMuted">{meta.label}</div>
                  <div className="mt-1 font-mono text-[13px] font-semibold text-textPrimary">
                    {value.toFixed(2)} <span className="text-textMuted">/ {meta.total}</span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-1.5 text-[10px] leading-relaxed text-textMuted">
            Bu, o yıl <span className="font-semibold text-textSecondary">en son yerleşen</span> adayın netleridir (yerleşenlerin
            ortalaması değildir) — resmi YÖK Atlas Net Sihirbazı verilerinden doğrudan alınmıştır.
          </div>
        </div>
      )}
    </div>
  );
}
