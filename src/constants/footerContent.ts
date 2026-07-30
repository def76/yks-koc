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
    title: "Keşfet",
    links: [
      { to: "/universiteler", label: "Üniversiteler" },
      { to: "/istatistikler", label: "İstatistikler" },
      { to: "/tercih-listem", label: "Tercih Listem" },
      { to: "/konu-dagilimi", label: "Konu Dağılımı" },
    ],
  },
  {
    title: "Diğer",
    links: [
      { to: "/hizli-ipuclari", label: "Hızlı İpuçları" },
      { to: "/sayac", label: "Sayaç" },
      { to: "/hesabim", label: "Hesabım" },
    ],
  },
];
