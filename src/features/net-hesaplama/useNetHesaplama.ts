import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PUAN_TURU_DERSLER, calculateFullResult, calculateNetScore, type PuanSonucu, type PuanTuruTam } from "@/services/puanHesaplama";

interface Answer {
  dogru?: string;
  yanlis?: string;
}

export interface BatterySubject {
  key: string;
  label: string;
  total: number;
}

export const TYT_BATTERY: BatterySubject[] = [
  { key: "turkce", label: "Türkçe", total: 40 },
  { key: "sosyal1", label: "Sosyal Bilimler", total: 20 },
  { key: "matematik", label: "Temel Matematik", total: 40 },
  { key: "fen", label: "Fen Bilimleri", total: 20 },
];

export const AYT_BATTERY: BatterySubject[] = [
  { key: "edebiyat", label: "Türk Dili ve Edebiyatı", total: 24 },
  { key: "tarih1", label: "Tarih-1", total: 10 },
  { key: "cografya1", label: "Coğrafya-1", total: 6 },
  { key: "tarih2", label: "Tarih-2", total: 11 },
  { key: "cografya2", label: "Coğrafya-2", total: 11 },
  { key: "felsefe", label: "Felsefe Grubu", total: 12 },
  { key: "din", label: "Din Kültürü ve Ahlak Bilgisi", total: 6 },
  { key: "mat_ayt", label: "AYT Matematik", total: 40 },
  { key: "fizik", label: "Fizik", total: 14 },
  { key: "kimya", label: "Kimya", total: 13 },
  { key: "biyoloji", label: "Biyoloji", total: 13 },
];

export const YDT_BATTERY: BatterySubject[] = [{ key: "ydt", label: "Yabancı Dil", total: 80 }];

const ALL_BATTERY = [...TYT_BATTERY, ...AYT_BATTERY, ...YDT_BATTERY];

export const PUAN_TURU_ORDER: PuanTuruTam[] = ["TYT", "SAY", "EA", "SOZ", "DIL"];

export function useNetHesaplama() {
  const navigate = useNavigate();
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [diplomaNotuStr, setDiplomaNotuStr] = useState("");
  const [dahaOnceYerlesti, setDahaOnceYerlesti] = useState(false);

  function setVal(key: string, field: "dogru" | "yanlis", val: string) {
    const subject = ALL_BATTERY.find((s) => s.key === key);
    setAnswers((p) => {
      const current = p[key] || {};
      let next = val;
      if (subject && val !== "") {
        const num = Math.max(0, Number(val) || 0);
        const otherField = field === "dogru" ? "yanlis" : "dogru";
        const otherNum = Math.max(0, Number(current[otherField]) || 0);
        const maxAllowed = Math.max(0, subject.total - otherNum);
        next = String(Math.min(num, maxAllowed));
      }
      return { ...p, [key]: { ...current, [field]: next } };
    });
  }

  function netFor(s: BatterySubject) {
    const a = answers[s.key] || {};
    const dogru = Math.min(s.total, Math.max(0, Number(a.dogru) || 0));
    const yanlisMax = Math.max(0, s.total - dogru);
    const yanlis = Math.min(yanlisMax, Math.max(0, Number(a.yanlis) || 0));
    const net = calculateNetScore(dogru, yanlis);
    return { dogru, yanlis, net };
  }

  function getNet(key: string) {
    const subject = ALL_BATTERY.find((s) => s.key === key);
    return subject ? netFor(subject).net : 0;
  }

  function isTouched(key: string) {
    const a = answers[key];
    return Boolean(a && ((a.dogru ?? "") !== "" || (a.yanlis ?? "") !== ""));
  }

  const diplomaNotu = diplomaNotuStr === "" ? null : Math.min(100, Math.max(0, Number(diplomaNotuStr) || 0));

  const puanSonuclari: Record<PuanTuruTam, PuanSonucu | null> = {} as Record<PuanTuruTam, PuanSonucu | null>;
  for (const puanTuru of PUAN_TURU_ORDER) {
    const subjectKeys = PUAN_TURU_DERSLER[puanTuru];
    const eksikVeri = !subjectKeys.every((k) => isTouched(k));
    if (eksikVeri) {
      puanSonuclari[puanTuru] = null;
      continue;
    }
    const netler: Record<string, number> = {};
    subjectKeys.forEach((k) => (netler[k] = getNet(k)));
    puanSonuclari[puanTuru] = calculateFullResult(netler, puanTuru, diplomaNotu, dahaOnceYerlesti);
  }

  const tytNetTotal = TYT_BATTERY.reduce((sum, s) => sum + getNet(s.key), 0);
  const aytNetTotal = AYT_BATTERY.reduce((sum, s) => sum + getNet(s.key), 0);
  const ydtNetTotal = getNet("ydt");

  function downloadImage() {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 360;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#0A0A0A";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#3D3D3D";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);
    ctx.fillStyle = "#9C9C99";
    ctx.font = "13px sans-serif";
    ctx.fillText("YKSPusulan — 2026 YKS Net Sonucu", 40, 56);
    ctx.fillStyle = "#F2F2F0";
    ctx.font = "600 40px serif";
    ctx.fillText(`TYT ${tytNetTotal.toFixed(2)} · AYT ${aytNetTotal.toFixed(2)} net`, 40, 130);
    ctx.font = "13px sans-serif";
    ctx.fillStyle = "#9C9C99";
    let y = 170;
    for (const puanTuru of PUAN_TURU_ORDER) {
      const sonuc = puanSonuclari[puanTuru];
      ctx.fillText(
        `${puanTuru}: ${sonuc ? `${sonuc.yerlestirmePuani.toFixed(2)} puan · ~${(sonuc.siralamaYerlestirme ?? sonuc.siralamaSinav).toLocaleString("tr-TR")}. sıralama` : "veri eksik"}`,
        40,
        y
      );
      y += 22;
    }
    ctx.fillStyle = "#5E5E5B";
    ctx.font = "11px sans-serif";
    ctx.fillText("Yaklaşık tahmin — resmi ÖSYM sonucu değildir.", 40, 335);
    const link = document.createElement("a");
    link.download = "yks-net-sonucu-2026.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  function handleImport() {
    const tyt: Record<string, string> = {};
    TYT_BATTERY.forEach((s) => {
      tyt[s.key] = getNet(s.key).toFixed(2);
    });
    const ayt: Record<string, string> = {
      mat_ayt: getNet("mat_ayt").toFixed(2),
      fizik: getNet("fizik").toFixed(2),
      kimya: getNet("kimya").toFixed(2),
      biyoloji: getNet("biyoloji").toFixed(2),
      edebiyat_sosyal1: (getNet("edebiyat") + getNet("tarih1") + getNet("cografya1")).toFixed(2),
      sosyal2: (getNet("tarih2") + getNet("cografya2") + getNet("felsefe") + getNet("din")).toFixed(2),
    };
    navigate("/koc-programi", { state: { importedTyt: tyt, importedAyt: ayt } });
  }

  return {
    answers,
    setVal,
    netFor,
    diplomaNotuStr,
    setDiplomaNotuStr,
    dahaOnceYerlesti,
    setDahaOnceYerlesti,
    puanSonuclari,
    tytNetTotal,
    aytNetTotal,
    ydtNetTotal,
    downloadImage,
    handleImport,
  };
}
