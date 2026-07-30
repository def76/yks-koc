export type HaftalikGunTuru = "calisma" | "deneme" | "tekrar";

export interface HaftalikGun {
  gun: string;
  tur: HaftalikGunTuru;
  gorevler: string[];
}

interface PlanSubjectLike {
  key: string;
  label: string;
  daysAllocated: number;
}

const GUNLER = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];

/**
 * Konu bitirme planını (bkz. useKocProgramiState'teki `plan`, aylık gün
 * dağılımı) basılabilir, haftalık bir çizelgeye çevirir. Pazar hep genel
 * tekrar günü; deneme günleri haftaya eşit aralıklı yerleştirilir; kalan
 * günlere en çok gün ayrılan dersten başlayarak dönüşümlü ders atanır.
 */
export function buildWeeklyProgram(plan: PlanSubjectLike[], weeklyDenemeSayisi: number): HaftalikGun[] {
  const denemeCount = Math.min(6, Math.max(0, weeklyDenemeSayisi));
  const denemeIdx = new Set<number>();
  for (let i = 0; i < denemeCount; i++) {
    denemeIdx.add(5 - Math.floor((i * 6) / denemeCount));
  }

  const studyDayIdx = [0, 1, 2, 3, 4, 5].filter((i) => !denemeIdx.has(i));
  const rotation = plan.filter((p) => p.daysAllocated > 0);

  return GUNLER.map((gun, i): HaftalikGun => {
    if (i === 6) {
      return {
        gun,
        tur: "tekrar",
        gorevler: ["Genel tekrar", "Bu haftanın yanlışlarını gözden geçir", "Eksik kalan konuları tamamla"],
      };
    }
    if (denemeIdx.has(i)) {
      return { gun, tur: "deneme", gorevler: ["Tam süreli deneme çöz", "Deneme analizi + yanlış analizi"] };
    }
    const slot = studyDayIdx.indexOf(i);
    const subj = rotation.length > 0 ? rotation[slot % rotation.length] : null;
    return {
      gun,
      tur: "calisma",
      gorevler: [subj ? `${subj.label} — konu çalışması` : "Genel çalışma", "30 Paragraf + 20 Problem"],
    };
  });
}
