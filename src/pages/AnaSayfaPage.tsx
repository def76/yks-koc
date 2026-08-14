import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Calculator,
  BarChart3,
  Compass,
  TrendingUp,
  LayoutGrid,
  Landmark,
  Star,
  Zap,
  Target,
  Hourglass,
  Trophy,
  Search,
  Briefcase,
  MessagesSquare,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MOTIVATION_SLOGANS, HOME_FEATURES, type HomeFeature } from "@/constants/homeContent";
import { HOME_FAQ } from "@/constants/faqContent";
import { FaqAccordion } from "@/components/ui/FaqAccordion";
import { useAuth } from "@/hooks/useAuth";
import { useCountUp } from "@/hooks/useCountUp";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Dashboard } from "@/features/dashboard/Dashboard";

const FEATURE_ICONS: Record<string, LucideIcon> = {
  "Net Hesaplama": Calculator,
  "İstatistikler": BarChart3,
  "Koç Programı": Compass,
  "Deneme Analizcim": TrendingUp,
  "Konu Dağılımı": LayoutGrid,
  "Üniversiteler": Landmark,
  "Tercih Listem": Star,
  "Hızlı İpuçları": Zap,
  "Hedeflerim": Target,
  "Sayaç": Hourglass,
  "En İyi Üniversiteler": Trophy,
  "Ara & Karşılaştır": Search,
  "İş Bulma": Briefcase,
  "Üniversite Yorumları": MessagesSquare,
};

function HeroStatCard() {
  const tyt = useCountUp(72.5, 1400);
  const ayt = useCountUp(51.75, 1400);
  const obp = useCountUp(92.3, 1400);
  const puan = useCountUp(468.42, 1700);
  const siralama = useCountUp(31284, 1700);

  return (
    <div className="relative w-full max-w-[300px]">
      <div className="absolute inset-0 -z-10 rounded-full bg-accent/25 blur-[70px]" />
      <Card>
        <div className="mb-2.5 font-mono text-[9px] uppercase tracking-[1.5px] text-textMuted md:mb-3.5 md:text-[10px]">
          Netlerini gir, sonucunu gör
        </div>
        <div className="space-y-2 text-[12.5px] md:space-y-2.5 md:text-[13.5px]">
          <div className="flex items-center justify-between">
            <span className="text-textSecondary">TYT</span>
            <span className="font-mono font-semibold text-textPrimary">{tyt.toFixed(2)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-textSecondary">AYT</span>
            <span className="font-mono font-semibold text-textPrimary">{ayt.toFixed(2)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-textSecondary">OBP</span>
            <span className="font-mono font-semibold text-textPrimary">{obp.toFixed(1)}</span>
          </div>
        </div>
        <div className="my-3 border-t border-border md:my-4" />
        <div className="mb-2.5 md:mb-3.5">
          <div className="text-[9.5px] uppercase tracking-wide text-textMuted md:text-[10.5px]">Puan</div>
          <div className="font-sora text-[clamp(22px,7vw,30px)] font-extrabold leading-tight text-textPrimary">{puan.toFixed(2)}</div>
        </div>
        <div>
          <div className="text-[9.5px] uppercase tracking-wide text-textMuted md:text-[10.5px]">Sıralama</div>
          <div className="font-sora text-[clamp(22px,7vw,30px)] font-extrabold leading-tight text-accent">
            {Math.round(siralama).toLocaleString("tr-TR")}
          </div>
        </div>
      </Card>
    </div>
  );
}

function Slogan({ text, accent }: { text: string; accent?: boolean }) {
  return (
    <div className="px-3 py-8 text-center md:py-14">
      <div
        className={`mx-auto max-w-[520px] font-sora text-[clamp(18px,5.5vw,23px)] font-bold leading-[1.45] tracking-tight ${accent ? "text-accent" : "text-textPrimary"}`}
      >
        {text}
      </div>
    </div>
  );
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function FeatureCard({ feature }: { feature: HomeFeature }) {
  const Icon = FEATURE_ICONS[feature.title] ?? Sparkles;
  return (
    <Card
      className="group mb-3 flex items-start gap-3 hover:shadow-[0_0_0_1px_var(--color-accent-glow-soft),0_10px_28px_rgba(0,0,0,0.22)] md:mb-3.5 md:gap-[18px]"
      style={{ borderColor: "var(--color-feature-border)" }}
    >
      <div className="mt-0.5 flex h-[26px] w-[26px] shrink-0 items-center justify-center text-accent md:h-[30px] md:w-[30px]">
        <Icon size={20} strokeWidth={1.6} />
      </div>
      <div className="flex-1">
        <div className="mb-1 font-sora text-[15px] font-bold text-accent md:mb-1.5 md:text-[17px]">{feature.title}</div>
        <div className="mb-2.5 text-[12px] leading-relaxed text-textSecondary md:mb-3.5 md:text-[13px]">{feature.desc}</div>
        <Link to={feature.to}>
          <Button variant="ghost" className="px-3.5 py-1.5 text-[12px] md:px-4 md:py-2 md:text-[12.5px]">
            {feature.cta} →
          </Button>
        </Link>
      </div>
    </Card>
  );
}

export default function AnaSayfaPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  usePageTitle(user ? "YKSPusulan | Dashboard" : "YKSPusulan | YKS Puan Hesaplama ve Akıllı Koç");

  if (loading) return null;
  if (user) return <Dashboard />;

  return (
    <div>
      <div className="relative left-1/2 right-1/2 -mx-[50vw] w-screen">
        <div className="mx-auto max-w-shell px-5 py-10 md:px-8 md:py-16">
          <div className="flex flex-col items-center gap-8 lg:flex-row lg:justify-between lg:gap-16">
            <div className="text-center lg:text-left">
              <div className="mb-3 font-mono text-[10px] uppercase tracking-[2px] text-textMuted md:mb-4 md:text-[11px]">YKSPusulan</div>
              <div className="mb-3 font-sora text-[clamp(26px,7.5vw,38px)] font-extrabold leading-[1.18] tracking-tight text-textPrimary md:mb-[18px]">
                YKS'de hedeflediğin <span className="text-accent">üniversiteye giden yol</span> burada başlıyor.
              </div>
              <div className="mx-auto mb-5 max-w-[440px] text-[13.5px] leading-relaxed text-textSecondary md:mb-7 md:text-[14.5px] lg:mx-0">
                Netlerini hesapla, koç programını oluştur, ilerlemeni takip et ve gerçek sıralamanı analiz et.
              </div>
              <div className="flex flex-wrap justify-center gap-2 lg:justify-start">
                <Button
                  variant="accent"
                  className="px-4 py-2.5 text-[13px] md:px-[22px] md:py-3 md:text-sm"
                  onClick={() => navigate("/net-hesaplama")}
                >
                  Hemen Başla →
                </Button>
                <Button
                  variant="ghost"
                  className="px-4 py-2.5 text-[13px] md:px-[22px] md:py-3 md:text-sm"
                  onClick={() => navigate("/universiteler")}
                >
                  Üniversite Ara
                </Button>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="w-full max-w-[240px] md:max-w-[300px]"
            >
              <HeroStatCard />
            </motion.div>
          </div>
        </div>
      </div>

      <Card className="mx-auto mb-5 max-w-[520px] text-center md:mb-7">
        <div className="mb-1.5 font-sora text-[14.5px] font-bold text-textPrimary md:text-[16px]">Verilerin kaybolmasın</div>
        <div className="mb-3 text-[12px] leading-relaxed text-textSecondary md:mb-4 md:text-[13px]">
          Kayıt olursan netlerin, çalışma programın ve tercih listen hesabına kaydedilir; başka bir cihazdan girdiğinde kaldığın yerden
          devam edersin.
        </div>
        <Link to="/hesabim">
          <Button variant="accent" className="px-4 py-2.5 text-[13px] md:px-[22px] md:py-3 md:text-sm">
            Kayıt Ol →
          </Button>
        </Link>
      </Card>

      {chunk(HOME_FEATURES, 3).map((group, gi) => (
        <div key={gi}>
          {gi === 0 && <Slogan text={MOTIVATION_SLOGANS[0]} />}
          {group.map((feature) => (
            <FeatureCard key={`${feature.to}-${feature.title}`} feature={feature} />
          ))}
        </div>
      ))}

      <Slogan text={MOTIVATION_SLOGANS[1]} accent />

      <div className="px-0 pb-7 pt-1 text-center md:pb-11">
        <Button
          variant="accent"
          className="px-6 py-3 text-[13.5px] md:px-[30px] md:py-3.5 md:text-[15px]"
          onClick={() => navigate("/koc-programi")}
        >
          Netlerini Gir, Başla →
        </Button>
      </div>

      <div className="pb-4">
        <div className="mb-4 text-center font-sora text-[clamp(18px,5vw,24px)] font-bold text-textPrimary md:mb-5">
          Sıkça Sorulan Sorular
        </div>
        <FaqAccordion items={HOME_FAQ} />
      </div>
    </div>
  );
}
