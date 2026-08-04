import { jsPDF } from "jspdf";
import type { ProgramGunGrubu } from "@/utils/programGecmisiYardimci";

export interface ProgramPdfBilgisi {
  programAdi: string;
  olusturulmaTarihi: string;
  sinavTarihi: string;
  gunlukSaat: number;
  haftalikDenemeSayisi: number;
  durum: "Aktif" | "Arşiv";
}

function fmtTarih(iso: string) {
  return new Date(iso).toLocaleDateString("tr-TR", { day: "2-digit", month: "long", year: "numeric" });
}

function fmtSure(dakika: number) {
  const saat = Math.floor(dakika / 60);
  const dk = Math.round(dakika % 60);
  if (saat === 0) return `${dk} dk`;
  return `${saat}s ${String(dk).padStart(2, "0")}dk`;
}

/**
 * FAZ 6.2.1 — Program Geçmişi'nin PDF çıktısını client-side üretir (`jspdf`, backend yok).
 * `gunGruplari` zaten bellekteki `days`/`tasks`'tan hesaplanmış geliyor (bkz.
 * `programGecmisiYardimci.programGunGruplariUret`) — bu fonksiyon YENİ bir Supabase sorgusu
 * ya da hesap algoritması İÇERMEZ, sadece metni sayfaya döşer.
 */
export function programPdfIndir(bilgi: ProgramPdfBilgisi, gunGruplari: ProgramGunGrubu[], filename = "koc-programi.pdf") {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const solMargin = 40;
  const sayfaGenislik = doc.internal.pageSize.getWidth();
  const sayfaYukseklik = doc.internal.pageSize.getHeight();
  let y = 50;

  function altSatiraGec(artis = 16) {
    y += artis;
    if (y > sayfaYukseklik - 50) {
      doc.addPage();
      y = 50;
    }
  }

  // FAZ 8.2 — YKSPusulan marka üst bilgisi (masthead). Mavi vurgu rengi mevcut
  // temadaki accent'e denk gelen RGB (10, 132, 255) — yeni bir renk sistemi DEĞİL.
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(10, 132, 255);
  doc.text("YKSPusulan", solMargin, y);
  doc.setTextColor(0, 0, 0);
  altSatiraGec(22);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(bilgi.programAdi, solMargin, y);
  altSatiraGec(26);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  const bilgiSatirlari = [
    `Oluşturulma tarihi: ${fmtTarih(bilgi.olusturulmaTarihi)}`,
    `Sınav tarihi: ${fmtTarih(bilgi.sinavTarihi)}`,
    `Günlük çalışma süresi: ${bilgi.gunlukSaat} saat`,
    `Haftalık deneme sayısı: ${bilgi.haftalikDenemeSayisi}`,
    `Durum: ${bilgi.durum}`,
  ];
  for (const satir of bilgiSatirlari) {
    doc.text(satir, solMargin, y);
    altSatiraGec();
  }
  altSatiraGec(8);

  for (const gun of gunGruplari) {
    if (y > sayfaYukseklik - 90) {
      doc.addPage();
      y = 50;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(gun.gun, solMargin, y);
    altSatiraGec(18);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    if (gun.gorevler.length === 0) {
      doc.setTextColor(120);
      doc.text("Görev yok.", solMargin + 12, y);
      doc.setTextColor(0);
      altSatiraGec();
    } else {
      for (const gv of gun.gorevler) {
        if (y > sayfaYukseklik - 50) {
          doc.addPage();
          y = 50;
        }
        const satir = `• ${gv.label}${gv.topic ? ` — ${gv.topic}` : ""}  (${fmtSure(gv.dakika)})`;
        doc.text(satir, solMargin + 12, y, { maxWidth: sayfaGenislik - solMargin * 2 - 12 });
        altSatiraGec();
      }
    }

    doc.setFont("helvetica", "bold");
    doc.text(`Toplam: ${fmtSure(gun.toplamDakika)}`, solMargin + 12, y);
    doc.setFont("helvetica", "normal");
    altSatiraGec(22);
  }

  // FAZ 8.2 — her sayfanın altına marka bilgisi (alt bilgi).
  const sayfaSayisi = doc.getNumberOfPages();
  for (let i = 1; i <= sayfaSayisi; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(140);
    doc.text("www.ykspusulan.com", solMargin, sayfaYukseklik - 25);
    doc.text(`${i} / ${sayfaSayisi}`, sayfaGenislik - solMargin - 20, sayfaYukseklik - 25);
    doc.setTextColor(0);
  }

  doc.save(filename);
}
