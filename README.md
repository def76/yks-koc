# YKS Koçu

TYT/AYT netlerini gir, gerçek ÖSYM istatistikleriyle sıralama tahmini al,
öncelikli konularını gör ve kişisel bir çalışma programı çıkar. React +
Vite + TypeScript + Tailwind + Supabase üzerinde çalışır.

## Mimari

- **Frontend** (bu repo): React Router ile sayfalar, form/validasyon için
  React Hook Form + Zod, animasyonlar için Framer Motion.
- **Kimlik doğrulama + veri**: Supabase (Auth + Postgres + Row Level
  Security). Giriş yapılmadan da tüm sekmeler tam çalışır (local state);
  giriş yapınca veriler Supabase'e senkronlanır ve cihazlar arası taşınır.
- **YÖK Atlas verisi**: ayrı bir FastAPI backend'i (`../yks-koc-backend`)
  gerçek üniversite/bölüm verisini salt-okunur proxy'ler; bu repo sadece
  `services/yokAtlasService.ts` üzerinden ona konuşur.

## Kurulum

```bash
npm install
```

### 1) Supabase projesi

1. https://supabase.com/dashboard adresinden ücretsiz bir proje oluştur.
2. Proje panelinde **SQL Editor** > `src/supabase/migrations/0001_init.sql`
   dosyasının içeriğini yapıştırıp çalıştır (tabloları + RLS politikalarını
   kurar).
3. (Opsiyonel) Google ile giriş için **Authentication > Providers > Google**'ı
   kendi Google Cloud Console kimlik bilgilerinle etkinleştir.
4. **Project Settings > API**'den `Project URL` ve `anon public` anahtarını al.

### 2) Ortam değişkenleri

`.env.example` dosyasını `.env` olarak kopyala ve doldur:

```bash
cp .env.example .env
```

| Değişken | Açıklama |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase proje URL'i |
| `VITE_SUPABASE_ANON_KEY` | Supabase `anon public` anahtarı |
| `VITE_YOKATLAS_API_URL` | Yerel FastAPI backend adresi (`../yks-koc-backend`, varsayılan `http://127.0.0.1:8000`) |

### 3) Çalıştır

```bash
npm run dev       # http://localhost:5173
npm run typecheck # tsc -b --noEmit
npm run build      # prod build
```

## Notlar

- `@supabase/supabase-js` `2.45.4` sürümüne **sabitlendi** (caret değil, tam
  sürüm). Daha yeni sürümler (2.5x/2.11x denendi) tip düzeyinde bir
  regresyon içeriyor: `createClient<Database>(...)` çağrısının generic
  varsayılan zinciri `Schema`'yı `never`'a çözümlüyor ve tüm
  `.from(...).select()/upsert()/update()` çağrıları tip hatası veriyor.
  Yükseltmeden önce `tsc -b --noEmit`'in temiz kaldığını doğrula.
- Dashboard, günlük/haftalık hedefler, akıllı çalışma programı v2, net
  geçmişi grafikleri, konu takibi UI'ı, motivasyon motoru, rozetler ve PDF
  export **Phase 2**'ye bırakıldı; bu sürümde sadece bunların DB tabloları
  (`study_plans`, `goals`, `study_sessions`, `badges`, `user_badges`)
  kullanılmadan hazır duruyor.
