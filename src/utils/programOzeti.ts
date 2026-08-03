/**
 * FAZ 7.0 — Program oluşturma öncesi/sonrası gösterilen konu özetini SAF olarak hesaplar.
 * Girdi zaten `useKocProgramiState.ts`'in `plan` (planWithKilit) dizisi — `topics`/`remainingTopics`/
 * `doneCount` alanları konuOncelikSkoru.ts/kazanimPotansiyeli.ts/onkosulKontrolu.ts'in (DOKUNULMAYAN
 * dosyalar) ürettiği, zaten var olan sonuçlar. Burada YENİ bir öncelik/filtreleme algoritması
 * YOK — sadece bu alanların toplamı alınıyor. `topic_progress` tablosuna da BURADA hiç erişilmiyor;
 * "tamamlandi" filtrelemesi zaten `plan` üretilirken (getStatus üzerinden) yapılmış durumda.
 */
export interface KonuOzetiKalemi {
  topics: unknown[];
  remainingTopics: unknown[];
  doneCount: number;
}

export interface KonuOzeti {
  toplamKonu: number;
  tamamlanan: number;
  yeniEklenen: number;
  /** Ne tamamlanmış ne bu tura dahil edilmiş (ör. önkoşulu bitmemiş, AYT/TYT kilidi vb.) — yeni bir kural DEĞİL, mevcut gating'lerin doğal sonucu. */
  atlanan: number;
}

export function konuOzetiHesapla(plan: KonuOzetiKalemi[]): KonuOzeti {
  const toplamKonu = plan.reduce((sum, p) => sum + p.topics.length, 0);
  const tamamlanan = plan.reduce((sum, p) => sum + p.doneCount, 0);
  const yeniEklenen = plan.reduce((sum, p) => sum + p.remainingTopics.length, 0);
  const atlanan = Math.max(0, toplamKonu - tamamlanan - yeniEklenen);
  return { toplamKonu, tamamlanan, yeniEklenen, atlanan };
}

/** "Seçtiğin derslerde tamamlanacak yeni konu bulunamadı" durumu: en az bir konu var, hepsi
 * ya tamamlanmış ya da programın tamamı için topics içinde bulunuyor ama hiçbiri bu tura
 * (remainingTopics) dahil edilmemiş VE geride "tamamlanmamış ama atlanmış" bir konu da yok —
 * yani gerçekten her şey bitmiş. */
export function tumKonularTamamlandiMi(ozet: KonuOzeti): boolean {
  return ozet.toplamKonu > 0 && ozet.yeniEklenen === 0 && ozet.tamamlanan === ozet.toplamKonu;
}
