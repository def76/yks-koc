import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { yokAtlasService } from "@/services/yokAtlasService";
import { env } from "@/lib/env";
import type { UniversiteApiSonuc } from "@/types/university";

interface UniversiteOzet {
  id: string;
  universite: string;
  il: string;
  universite_turu: string;
}

// Yorumlar bölüme değil üniversiteye bağlı olduğu için arama sonuçları
// üniversite bazında tekilleştiriliyor (aynı üniversitenin onlarca bölüm
// satırı tek bir karta iniyor).
function tekillestir(rows: UniversiteApiSonuc[]): UniversiteOzet[] {
  const seen = new Map<string, UniversiteOzet>();
  for (const r of rows) {
    if (!seen.has(r.universite)) {
      seen.set(r.universite, { id: String(r.kilavuz_kodu), universite: r.universite, il: r.il, universite_turu: r.universite_turu });
    }
  }
  return [...seen.values()];
}

// Kendi yorum sistemimiz yok — gerçek üniversite yorumu barındıran, izin
// verilmiş bir veri kaynağımız olmadığı için burada uydurma yorum/istatistik
// göstermek yerine doğrudan anlatsin.com'a (gerçek öğrenci yorumları olan
// bağımsız bir siteye) yönlendiriyoruz.
export default function UniversiteYorumlariPage() {
  const [universiteQuery, setUniversiteQuery] = useState("");
  const [ilQuery, setIlQuery] = useState("");
  const [results, setResults] = useState<UniversiteApiSonuc[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "live" | "offline">("idle");
  const [hata, setHata] = useState("");

  const hasQuery = universiteQuery.trim().length >= 2 || ilQuery.trim().length >= 2;

  useEffect(() => {
    if (!hasQuery) {
      setResults([]);
      setStatus("idle");
      setHata("");
      return;
    }
    setStatus("loading");
    const id = setTimeout(() => {
      yokAtlasService
        .search({
          universite: universiteQuery.trim() || undefined,
          il: ilQuery.trim() || undefined,
          limit: 300,
        })
        .then((data) => {
          setResults(data.results || []);
          setHata(data.hata ? `Tam eşleşme bulunamadı (${data.hata}).` : "");
          setStatus("live");
        })
        .catch(() => {
          setResults([]);
          setStatus("offline");
        });
    }, 400);
    return () => clearTimeout(id);
  }, [universiteQuery, ilQuery, hasQuery]);

  const universiteler = tekillestir(results);

  return (
    <div>
      <Card className="mb-3.5 text-xs leading-relaxed text-textSecondary">
        {status === "live" && <span>Bir üniversite ara, gerçek öğrenci yorumlarını görmek için Anlatsın'a git.</span>}
        {status === "loading" && <span>Aranıyor…</span>}
        {status === "idle" && <span>Üniversite veya şehir alanına yazmaya başla.</span>}
        {status === "offline" && <span>Backend'e ulaşılamadı. Yerel backend'in ({env.yokAtlasApiUrl}) çalıştığından emin ol.</span>}
        {hata && <div className="mt-1.5 text-negative">{hata}</div>}
      </Card>

      <div className="mb-3.5 flex flex-wrap gap-2">
        <input
          placeholder="Üniversite"
          value={universiteQuery}
          onChange={(e) => setUniversiteQuery(e.target.value)}
          className="flex-[1_1_150px] rounded-input border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2.5 text-[13px] text-textPrimary"
        />
        <input
          placeholder="Şehir"
          value={ilQuery}
          onChange={(e) => setIlQuery(e.target.value)}
          className="flex-[1_1_110px] rounded-input border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2.5 text-[13px] text-textPrimary"
        />
      </div>

      {universiteler.length === 0 && status !== "loading" && (
        <Card className="text-center text-[13px] text-textMuted">{hasQuery ? "Sonuç bulunamadı." : "Yorumlarını görmek istediğin üniversiteyi ara."}</Card>
      )}

      {universiteler.map((u) => (
        <Card key={u.id} className="mb-2.5 flex items-center justify-between gap-2">
          <div>
            <div className="text-sm font-semibold text-accent">{u.universite}</div>
            <div className="mt-0.5 text-xs text-textPrimary">
              {u.il} · {u.universite_turu === "DEVLET" ? "Devlet" : "Vakıf"}
            </div>
          </div>
          <a
            href={`https://www.google.com/search?q=${encodeURIComponent(`site:anlatsin.com ${u.universite}`)}`}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 rounded-full border-[1.5px] border-borderStrong px-3 py-2 text-center text-xs font-semibold text-textPrimary hover:bg-cardRaised"
          >
            Anlatsın'da Gör ↗
          </a>
        </Card>
      ))}
    </div>
  );
}
