export interface FooterLink {
  to: string;
  label: string;
}

export interface FooterGroup {
  title: string;
  links: FooterLink[];
}

export const FOOTER_GROUPS: FooterGroup[] = [
  {
    title: "Araçlar",
    links: [
      { to: "/net-hesaplama", label: "Net Hesaplama" },
      { to: "/koc-programi", label: "Koç Programı" },
      { to: "/net-gecmisi", label: "Deneme Analizcim" },
      { to: "/hedeflerim", label: "Hedeflerim" },
    ],
  },
  {
    title: "Üniversiteler",
    links: [
      { to: "/universiteler", label: "Tercih Simülasyonu" },
      { to: "/istatistikler?tab=universiteler", label: "En İyi Üniversiteler" },
      { to: "/ara-karsilastir", label: "Ara & Karşılaştır" },
      { to: "/universite-yorumlari", label: "Üniversite Yorumları" },
      { to: "/istatistikler?tab=isbulma", label: "İş Bulma" },
    ],
  },
  {
    title: "Keşfet",
    links: [
      { to: "/istatistikler", label: "İstatistikler" },
      { to: "/tercih-listem", label: "Tercih Listem" },
      { to: "/konu-dagilimi", label: "Konu Dağılımı" },
      { to: "/hizli-ipuclari", label: "Hızlı İpuçları" },
    ],
  },
  {
    title: "Diğer",
    links: [
      { to: "/sayac", label: "Sayaç" },
      { to: "/hesabim", label: "Hesabım" },
    ],
  },
];
