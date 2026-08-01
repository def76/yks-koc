# data/kaynaklar.json nasıl doldurulur

Bu dosya, konu anlatım videolarını çekeceğimiz YouTube playlist'lerinin listesi.
Her satır bir "kaynak" (bir hocanın bir dersteki kampı/playlist'i). `scripts/fetch-playlists.ts`
buradaki her `playlistId`'yi okuyup videoları `data/videolar.json`'a çeker.

## Alan alan doldurma rehberi

| Alan | Açıklama |
|---|---|
| `id` | Benzersiz, kebab-case bir kimlik. Öneri: `hoca-slug-ders-slug` (örn. `rehber-hoca-ayt-fizik`). |
| `hoca` | Hocanın/eğitmenin adı (görünen isim). |
| `kanal` | YouTube kanal adı (hoca ile aynı olabilir, farklıysa ayrı yaz). |
| `kanalUrl` | Kanalın YouTube URL'i (`https://www.youtube.com/@...`). |
| `ders` | **`data/konular.json`'daki bir `grup` değeriyle BİREBİR aynı olmalı** (aşağıdaki listeye bak). Alan adı "ders" ama karşılığı `grup`. |
| `altDers` | *(opsiyonel)* `data/konular.json`'daki bir `ders` değeriyle birebir aynı olmalı (ör. `"Fizik"`). Doluysa eşleştirme SADECE o derse daralır — bkz. aşağıdaki tuzak notu. |
| `playlistId` | Playlist URL'indeki `list=` parametresinin değeri (aşağıda nasıl bulunacağı anlatılıyor). Doldurulmamışsa `""` bırak — script o satırı atlar. |
| `playlistUrl` | Playlist'in tam URL'i (referans için, script tarafından kullanılmıyor). |
| `tip` | `sifirdan-kamp` \| `tekrar-kampi` \| `soru-cozumu` |
| `tempo` | `hizli` \| `detayli` |
| `sonKontrol` | `YYYY-MM-DD` — bu satırı en son ne zaman gözden geçirdiğini not et. |

## playlistId nasıl bulunur

Bir YouTube playlist'ini açtığında adres çubuğunda şöyle bir URL görürsün:

```
https://www.youtube.com/playlist?list=PLxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

`list=` işaretinden sonraki kısım (`PL` ile başlayan) `playlistId`'dir. Bir videonun
içinde açık bir playlist'teysen adres `https://www.youtube.com/watch?v=...&list=PLxxx...`
şeklinde olur — yine `list=`'ten sonrasını al.

## `ders` alanı için geçerli değerler (data/konular.json → grup)

```
Türkçe
Temel Matematik        (kapsar: Matematik, Geometri — TYT)
Fen Bilimleri           (kapsar: Fizik, Kimya, Biyoloji — TYT)
Sosyal Bilimler         (kapsar: Tarih, Coğrafya, Felsefe, Din Kültürü — TYT)
AYT Matematik
AYT Geometri
AYT Fizik
AYT Kimya
AYT Biyoloji
AYT Türk Dili ve Edebiyatı
AYT Tarih-1
AYT Tarih-2
AYT Coğrafya-1
AYT Coğrafya-2
AYT Felsefe Grubu
AYT Din Kültürü
Yabancı Dil
```

**Önemli tuzak ve çözümü:** TYT tarafında `grup` bazı derslerde birden fazla
dersi birden kapsıyor (`Fen Bilimleri` = Fizik+Kimya+Biyoloji üçü birden,
`Sosyal Bilimler` = Tarih+Coğrafya+Felsefe+Din Kültürü dördü birden,
`Temel Matematik` = Matematik+Geometri). Bir playlist SADECE "TYT Fizik"
konularını işliyorsa ama `ders: "Fen Bilimleri"` yazıp `altDers` boş
bırakırsan, eşleştirme scripti (`match-videos.ts`) o videoları Fizik'in
yanında Kimya ve Biyoloji konularıyla da karşılaştırır — yanlış eşleşme
riski artar. Bunu önlemek için `altDers: "Fizik"` yaz; eşleştirme o zaman
sadece "Fen Bilimleri" grubundaki Fizik konularıyla sınırlanır. Örnek:

```json
{ "ders": "Fen Bilimleri", "altDers": "Fizik" }
{ "ders": "Sosyal Bilimler", "altDers": "Tarih" }
{ "ders": "Temel Matematik", "altDers": "Geometri" }
```

Hoca gerçekten TYT Fen Bilimleri'ni (veya Sosyal Bilimler'i) tek bir kampta
birden fazla dersle birlikte işliyorsa `altDers`'i boş bırak — o zaman
grubun tamamı aday olur, ki bu doğru davranıştır. AYT tarafında zaten her
grup tek bir derse karşılık geldiği için (`AYT Fizik` -> sadece Fizik gibi)
`altDers` gerekmez.

## Sıradaki adımlar

1. `.env` dosyana `YOUTUBE_API_KEY=...` ekle (bkz. `.env.example`).
2. `npm run fetch-playlists` — videoları çeker, `data/videolar.json`'u doldurur.
3. `npm run match-videos` — videoları konularla eşleştirir, `reports/eslesmeyen-videolar.md`
   raporunu oluşturur. Düşük güvenli eşleşmeleri elle düzelt (`konuId` yaz,
   `eslesmeGuveni: "manuel"` yap) — bir sonraki çalıştırmada bu satırlara dokunulmaz.
4. `npm run hesapla-sureler` — `data/konular.json`'a `videoSureSaniye`/`calismaSureSaniye`
   alanlarını yazar.
5. Ayda bir `npm run check-links` — silinmiş/gizlenmiş videoları raporlar.

Detaylı script açıklamaları için `scripts/README.md`'ye bak.
