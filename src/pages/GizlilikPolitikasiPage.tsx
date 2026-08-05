import { Card } from "@/components/ui/Card";

const SECTIONS = [
  {
    title: "1. Topladığımız Veriler",
    body: [
      "Hesap bilgileri: Kayıt olurken sağladığınız ad, e-posta adresi ve şifre (şifreler güvenli şekilde saklanır, biz doğrudan erişemeyiz).",
      "Kullanım verileri: Girdiğiniz TYT/AYT net skorları, tercih listeniz, çalışma programı tercihleriniz ve konu ilerleme durumunuz.",
      "Oturum bilgileri (çerezler): Giriş yapmış olarak kalmanızı sağlamak için oturum çerezleri kullanıyoruz.",
      "Reklam ve analiz verileri: Platformumuzda reklam gösterimi için üçüncü taraf reklam servisleri kullanılmaktadır. Bu servisler, cihaz ve kullanım bilgilerini kendi gizlilik politikaları çerçevesinde işleyebilir.",
    ],
  },
  {
    title: "2. Verilerinizi Nasıl Kullanıyoruz",
    body: [
      "Topladığımız veriler; size özel sıralama tahmini, konu önceliklendirme, çalışma programı oluşturma ve tercih listesi hizmetlerini sunmak için kullanılır. Verileriniz üçüncü taraflara satılmaz.",
    ],
  },
  {
    title: "3. Üçüncü Taraf Servisler",
    body: [
      "Platformumuz; hesap yönetimi ve veri saklama için Supabase, üniversite/bölüm verileri için YÖK Atlas, konu anlatım videosu önerileri için YouTube API ve reklam gösterimi için reklam ortakları ile çalışmaktadır. Bu servislerin kendi gizlilik politikaları geçerlidir.",
    ],
  },
  {
    title: "4. 18 Yaş Altı Kullanıcılar",
    body: [
      "Platformumuz lise öğrencilerine yönelik olduğu için 18 yaş altındaki kullanıcılar tarafından da kullanılabilir. 18 yaş altı kullanıcıların platformu kullanırken veli/vasi gözetiminde olmaları önerilir.",
    ],
  },
  {
    title: "5. Haklarınız",
    body: [
      "Hesabınızla ilişkili verilerinize erişme, düzeltme veya silinmesini talep etme hakkına sahipsiniz. Bu talepleriniz için ykspusulan@gmail.com adresinden bize ulaşabilirsiniz.",
    ],
  },
  {
    title: "6. Değişiklikler",
    body: ["Bu politika zaman zaman güncellenebilir. Önemli değişikliklerde kullanıcılarımızı bilgilendireceğiz."],
  },
];

export default function GizlilikPolitikasiPage() {
  return (
    <div>
      <h1 className="mb-1 font-sora text-[22px] font-bold tracking-tight text-textPrimary">Gizlilik Politikası</h1>
      <div className="mb-4 text-[11.5px] text-textMuted">Son güncelleme: 5 Ağustos 2026</div>
      <Card className="space-y-4 text-[13px] leading-relaxed text-textSecondary">
        <p>
          YKS Pusulan ("biz", "platform") olarak kullanıcılarımızın gizliliğine önem veriyoruz. Bu Gizlilik Politikası, platformumuzu
          kullanırken hangi verilerin toplandığını, nasıl kullanıldığını ve haklarınızın neler olduğunu açıklar.
        </p>
        {SECTIONS.map((s) => (
          <div key={s.title}>
            <div className="mb-1.5 text-[13.5px] font-semibold text-textPrimary">{s.title}</div>
            {s.body.length > 1 ? (
              <ul className="list-disc space-y-1.5 pl-5">
                {s.body.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            ) : (
              <p>{s.body[0]}</p>
            )}
          </div>
        ))}
      </Card>
    </div>
  );
}
