# Video kaynak altyapısı — scriptler

Konu anlatım videolarını YouTube Data API v3 üzerinden çekip (scraping yok)
`data/konular.json`'daki konularla eşleştiren ve süre alanlarını hesaplayan
scriptler. Bu aşamada UI yok — sadece veri üretimi.

## Kurulum

1. Bir Google Cloud projesinde "YouTube Data API v3"ü etkinleştir, bir API
   anahtarı oluştur.
2. Proje kökünde `.env` dosyasına ekle:
   ```
   YOUTUBE_API_KEY=AIza...
   ```
3. `data/kaynaklar.json`'u doldur — bkz. `data/README.md`.

## Çalıştırma sırası

```bash
npm run fetch-playlists   # data/kaynaklar.json -> data/videolar.json
npm run match-videos      # videoları sınıflandırır + konular.json'daki konularla eşleştirir
npm run hesapla-sureler   # data/konular.json'a konuAnlatimSureSaniye/calismaSureSaniye yazar
npm run hesapla-sureler -- --dry-run   # aynısı ama dosyaya yazmadan sadece raporu basar
npm run check-links       # (ayda bir) silinmiş/erişilemeyen videoları raporlar
```

Her script `tsx` ile doğrudan TypeScript olarak çalışır, ayrı bir derleme adımı yok.

## Script özeti

### `fetch-playlists.ts`
`data/kaynaklar.json`'daki her `playlistId` için `playlistItems.list` +
`videos.list` çağırır, süreyi (ISO 8601 → saniye) çıkarır, `data/videolar.json`'a
yazar. **İdempotent**: bir videonun daha önce atanmış `konuId`/`eslesmeGuveni`'i
varsa korunur, sadece YouTube'dan gelen alanlar (başlık/süre/sıra) tazelenir ve
yeni videolar eklenir. Silinmiş/gizli videolar atlanır ve konsola raporlanır.

### `match-videos.ts`
Önce her videoyu **türüne göre sınıflandırır** (`lib/classify.ts`, aşağıya bak),
sonuç `videoTipi` alanına yazılır. Sonra **SADECE `"konu-anlatimi"`** türündeki
videoları `data/konu-aliaslari.json`'daki takma ad sözlüğüyle eşleştirir
(`kaynaklar.json`'daki `ders` alanı = `konu.grup`, varsa `altDers` ile
daraltılmış aday havuzunda). `"soru-cozumu"`, `"tekrar"`, `"tanitim"`, `"shorts"`
videoları hiç eşleştirmeye sokulmaz — `konuId: null`, `eslesmeGuveni: null` kalır.

**Neden takma ad sözlüğü, konu.ad ile karakter-benzerliği değil:** kamp
videoları bizim konu listemizden çok daha ince bölünmüş (ör. "Faktöriyel",
"Asal Sayılar", "Ardışık Sayılar" hepsi bizde tek "Temel Kavramlar" konusu
altında) — karakter benzerliği bu eşlemeyi bulamıyordu (`ESLESME_ESIGI_YUKSEK`
tabanlı eski yöntemle sadece %11.5 eşleşme oranı alınmıştı).

Algoritma (`lib/segment.ts` + `lib/normalize.ts`):
1. Başlıktan **konu segmentini** çıkar: `|` varsa kamp-adı/gün-video sayacı/
   "Konu Anlatımı"/hoca-kanal adı segmentlerini eleyip kalan en uzun segmenti al;
   `"Ders N - X"` formatındaysa `X`'i al.
2. Segmenti normalize et: Türkçe katla + küçük harf + SONDAKİ sayı ekini at
   (`"Ebob-Ekok 2"` → `"ebob ekok"`).
3. `data/konu-aliaslari.json`'da bu dersin konuları için **TAM eşleşme** ara
   → bulursa `konuId` atanır, `eslesmeGuveni: "yuksek"`.
4. Bulamazsa alias'lar üzerinde Sørensen–Dice fuzzy dene, eşik `config.ts` →
   `ALIAS_FUZZY_ESIGI` (0.75) → geçerse `konuId` yine atanır ama
   `eslesmeGuveni: "dusuk"` (elle onay bekliyor).
5. O da olmazsa `konuId: null`, `eslesmeGuveni: "dusuk"`, `reports/eslesmeyen-videolar.md`'ye
   (çıkarılan segment + en yakın 3 alias adayı + skor) yazılır.

`eslesmeGuveni: "manuel"` olan kayıtlara (konuId/eslesmeGuveni) asla
dokunulmaz — `videoTipi` yine de her çalıştırmada tazelenir (elle düzeltilecek
bir "manuel" durumu yok, deterministik bir fonksiyon).

Bir konuya birden fazla video eşleşebilir (kamp bölümleri) — bu beklenen davranış.

### `data/konu-aliaslari.json`
`{ konuId: string[] }` — her konu için, gerçek video başlıklarından türetilmiş
normalize edilmiş takma adlar listesi. **Şimdilik sadece TYT Matematik'in 23
konusu dolu**; diğer dersler için boş/eksik — o derslerin videoları bu yüzden
adım 5'e düşüp rapora yazılacak, bu beklenen bir durum, henüz doldurulmadı.
Elle düzenlenir; her konunun kendi `ad`'ının normalize hâli de bir alias
olarak eklenmiştir (kendi kendine tam eşleşme her zaman çalışsın diye).

### `lib/classify.ts`
`classifyVideoTitle(baslik)` — başlığı sıralı kurallarla (`config.ts`'de
diziler halinde tanımlı, ilk eşleşen kazanır) sınıflandırır. Tümü
`temelNormallestir` ile Türkçe katlanmış ama gürültü kelimeleri SİLİNMEMİŞ
metin üzerinde çalışır (çünkü "kamp"/"soru"/"tanıtım" gibi kelimeler burada
sinyaldir):
1. `SHORTS_DESENLERI`: "#shorts" veya "Shorts N" → `shorts`
2. `TANITIM_DESENLERI`: "kamp... başlıyor", "kamplarımız", "tanıtım", "duyuru",
   "tayfa başlıyoruz", "bilgilendirme", "video destekli defter" → `tanitim`
3. `TEKRAR_DESENLERI`: "tekrar kamp...", "full check-up"/"check up", "genel
   tekrar" → `tekrar` (dikkat: "tekrarlı" — ör. "Tekrarlı Permütasyon" konu
   adı — bilerek YAKALANMAZ, çünkü "tekrar" izole kelime + "kamp..." şartı var)
4. `SORU_COZUMU_DESENLERI`: "soru çözümü", "ösym yaklaşım", "bire bir ösym",
   "beceri temelli", "test çözümü", "çıkmış soru", "kamp sorusu" → `soru-cozumu`
5. Hiçbiri eşleşmezse → **varsayılan: `konu-anlatimi`**

### `hesapla-sureler.ts`
Sadece `videoTipi: "konu-anlatimi"` VE `eslesmeGuveni` `"yuksek"`/`"manuel"` olan
videoları sayar. Konu başına: önce hoca bazında video sürelerini topla, sonra
**hocalar arası medyan** al (ortalama değil — bir hocanın anormal uzun/kısa
kampı diğerlerini bozmasın diye) → `konuAnlatimSureSaniye`.
`calismaSureSaniye = konuAnlatimSureSaniye * EK_CALISMA_KATSAYISI`
(katsayı `config.ts`'de, başlangıç 3.0 — soru çözümü artık ayrıca ölçülmediği
için kendi soru bankası çözümü + tekrar bu katsayının içinde varsayılıyor).

`soru-cozumu` videoları **hiç sayılmaz**. `Konu.soruCozumSureSaniye` alanı
types.ts'de ileride kullanılmak üzere duruyor ama bu script onu hesaplamıyor/
yazmıyor.

`data/konular.json`'u yerinde günceller (`--dry-run` ile sadece konsola basar,
dosyaya dokunmaz). **Not:** dosya tek-satır-per-konu formatında yeniden yazılır;
konu grupları arasındaki kozmetik boş satırlar bu işlemde kaybolur (veri/sıra
değişmez, sadece görsel boşluklar). Konsola ayrıca konu × hoca kırılım tablosu
(her hocanın o konudaki toplam saati + medyan + calismaSure) ve hiç
`konu-anlatimi` videosu eşleşmemiş konuların listesi basılır — bunlar ileride
model tahminiyle doldurulacak.

### `check-links.ts`
`data/videolar.json`'daki tüm `videoId`'leri toplu kontrol eder, artık
erişilemeyenleri `reports/link-kontrolu.md`'ye yazar. Otomatik silme yapmaz —
temizlik elle veya `fetch-playlists`'i tekrar çalıştırarak yapılır.

## Bilinen sınırlamalar

- TYT'de `grup` alanı birden fazla dersi kapsayabilir (`Fen Bilimleri` =
  Fizik+Kimya+Biyoloji). Böyle bir grup için eşleştirme adayları o grubun TÜM
  derslerini içerir — bkz. `data/README.md`'deki tuzak notu.
- Fuzzy adım salt karakter-ikilisi tabanlı; eşanlamlı ama yazım olarak uzak
  segmentlerde ("Türev'e Giriş" vs "Anlık Değişim Oranı") düşük skor verip
  hiç eşleşmeyebilir — bu beklenen, rapor dosyası tam bunun için var.
- `konu-aliaslari.json` sadece TYT Matematik için dolu; diğer dersler
  eklendikçe aynı yöntemle (gerçek video başlıklarından segment çıkarıp
  doğru konu id'sine elle atayarak) genişletilmesi gerekiyor.
