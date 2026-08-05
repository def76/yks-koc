import { Link } from "react-router-dom";
import { Card } from "@/components/ui/Card";

export default function HakkimizdaPage() {
  return (
    <div>
      <h1 className="mb-4 font-sora text-[22px] font-bold tracking-tight text-textPrimary">Hakkımızda</h1>
      <Card className="space-y-4 text-[13px] leading-relaxed text-textSecondary">
        <p>
          YKS Pusulan, YKS'ye hazırlanan öğrencilere sınav sürecini daha planlı ve anlaşılır hale getirmek için geliştirilmiş bir dijital
          rehberlik platformudur.
        </p>
        <p>
          Amacımız, öğrencilerin girdikleri net skorlarına göre gerçekçi bir sıralama tahmini görmelerini, hangi konulara öncelik
          vermeleri gerektiğini net şekilde bilmelerini ve kendilerine özel bir çalışma programına sahip olmalarını sağlamak. YKS
          Pusulan; net-sıralama hesaplama, konu önceliklendirme, kişiselleştirilmiş çalışma programı ve ÖSYM tercih sürecine benzer bir
          tercih listesi simülasyonu gibi araçları tek bir platformda bir araya getirir.
        </p>
        <p>
          Ekibimiz, sınav sürecinin öğrenciler için stresli ve dağınık geçebildiğini biliyor; bu yüzden YKS Pusulan'ı, veriye dayalı ve
          sade bir yol haritası sunmak amacıyla geliştiriyoruz.
        </p>
        <p>
          Görüş, öneri ve iş birliği talepleriniz için bize{" "}
          <Link to="/iletisim" className="font-semibold text-accent">
            İletişim
          </Link>{" "}
          sayfasından ulaşabilirsiniz.
        </p>
      </Card>
    </div>
  );
}
