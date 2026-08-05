import { Card } from "@/components/ui/Card";

const SECTIONS = [
  {
    title: "1. Hizmetin Kapsamı",
    body: "YKS Pusulan; net-sıralama tahmini, konu önceliklendirme, çalışma programı önerisi ve tercih listesi simülasyonu gibi araçlar sunan bir eğitim destek platformudur. Platformda sunulan sıralama ve puan tahminleri yaklaşık/tahmini değerlerdir, gerçek ÖSYM sonuçlarıyla birebir örtüşmeyebilir; resmi bir sonuç veya garanti niteliği taşımaz.",
  },
  {
    title: "2. Hesap Sorumluluğu",
    body: "Hesabınızın güvenliğinden siz sorumlusunuz. Hesap bilgilerinizi üçüncü kişilerle paylaşmamanızı öneririz.",
  },
  {
    title: "3. Kabul Edilebilir Kullanım",
    body: "Platformu yasa dışı amaçlarla, başkalarının haklarını ihlal edecek şekilde veya sistemin işleyişine zarar verecek biçimde (kötü amaçlı yazılım, otomatik veri kazıma vb.) kullanamazsınız.",
  },
  {
    title: "4. İçerik ve Fikri Mülkiyet",
    body: "Platformdaki tasarım, yazılım ve özgün içerikler YKS Pusulan'a aittir. Üçüncü taraf verileri (YÖK Atlas, YouTube içerikleri vb.) kendi kaynaklarına aittir ve ilgili platformların şartlarına tabidir.",
  },
  {
    title: "5. Sorumluluk Reddi",
    body: "YKS Pusulan, sunduğu tahmin ve önerilerin doğruluğu konusunda azami özeni gösterir ancak bu tahminlere dayanarak alınan kararlardan (üniversite/bölüm tercihi dahil) doğabilecek sonuçlardan sorumlu tutulamaz. Nihai tercih kararınızı resmi ÖSYM kaynaklarını da dikkate alarak vermeniz önerilir.",
  },
  {
    title: "6. Değişiklikler",
    body: "Bu şartlar zaman zaman güncellenebilir. Güncel şartlar her zaman bu sayfada yayınlanır.",
  },
  {
    title: "7. İletişim",
    body: "Kullanım şartlarıyla ilgili sorularınız için ykspusulan@gmail.com adresinden bize ulaşabilirsiniz.",
  },
];

export default function KullanimSartlariPage() {
  return (
    <div>
      <h1 className="mb-1 font-sora text-[22px] font-bold tracking-tight text-textPrimary">Kullanım Şartları</h1>
      <div className="mb-4 text-[11.5px] text-textMuted">Son güncelleme: 5 Ağustos 2026</div>
      <Card className="space-y-4 text-[13px] leading-relaxed text-textSecondary">
        <p>YKS Pusulan'ı kullanarak aşağıdaki şartları kabul etmiş sayılırsınız.</p>
        {SECTIONS.map((s) => (
          <div key={s.title}>
            <div className="mb-1.5 text-[13.5px] font-semibold text-textPrimary">{s.title}</div>
            <p>{s.body}</p>
          </div>
        ))}
      </Card>
    </div>
  );
}
