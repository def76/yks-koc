import { useState, useEffect, useMemo, Fragment } from "react";
import { TYT_TOPIC_DAGILIMI, TYT_YEARS } from "./tytDagilim";
import { AYT_TOPIC_DAGILIMI } from "./aytDagilim";

const DARK_THEME = {
  bg: "#0A0A0C",
  card: "#141416",
  cardRaised: "#1C1C1F",
  border: "#26262A",
  borderStrong: "#3A3A3E",
  textPrimary: "#F5F5F7",
  textSecondary: "#A1A1A6",
  textMuted: "#6E6E73",
  accent: "#0A84FF",
  accentText: "#FFFFFF",
  positive: "#0CA30C",
  negative: "#D03B3B",
};

const LIGHT_THEME = {
  bg: "#FFFFFF",
  card: "#F5F5F7",
  cardRaised: "#FFFFFF",
  border: "#E5E5EA",
  borderStrong: "#D1D1D6",
  textPrimary: "#1D1D1F",
  textSecondary: "#6E6E73",
  textMuted: "#8E8E93",
  accent: "#0071E3",
  accentText: "#FFFFFF",
  positive: "#006300",
  negative: "#D03B3B",
};

const THEME_STORAGE_KEY = "yksKocTheme";

// Bileşenler her render'da bu SAYNI objenin alanlarını okuyor; tema değişince
// içeriğini mutasyona uğratıp App'te bir state güncellemesiyle yeniden render
// tetikliyoruz. Böylece her bileşeni context'e bağlamadan tema anında değişir.
const COLOR = { ...DARK_THEME };

function applyTheme(name) {
  Object.assign(COLOR, name === "light" ? LIGHT_THEME : DARK_THEME);
}

function ThemeToggleIcon({ theme }) {
  return theme === "dark" ? (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 2.5v2.5M12 19v2.5M4.5 12H2M22 12h-2.5M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" />
    </svg>
  );
}

const TRACKS = {
  sayisal: {
    label: "Sayısal (MF)",
    pool: 1100000,
    subjects: [
      { key: "mat_ayt", label: "AYT Matematik", total: 40, topics: ["Fonksiyonlar", "Türev", "İntegral", "Trigonometri", "Analitik Geometri"] },
      { key: "fizik", label: "Fizik", total: 14, topics: ["Kuvvet ve Hareket", "Elektrik-Manyetizma", "Optik", "Modern Fizik"] },
      { key: "kimya", label: "Kimya", total: 13, topics: ["Kimyasal Türler", "Kimyasal Hesaplamalar", "Karışımlar", "Asit-Baz"] },
      { key: "biyoloji", label: "Biyoloji", total: 13, topics: ["Hücre Bölünmeleri", "Kalıtım", "Ekosistem", "Sistemler"] },
    ],
  },
  ea: {
    label: "Eşit Ağırlık (TM)",
    pool: 850000,
    subjects: [
      { key: "mat_ayt", label: "AYT Matematik", total: 40, topics: ["Fonksiyonlar", "Türev", "İntegral", "Trigonometri", "Analitik Geometri"] },
      { key: "edebiyat_sosyal1", label: "Edebiyat - Sosyal 1", total: 40, topics: ["Türk Edebiyatı", "Tarih-1", "Coğrafya-1"] },
    ],
  },
  sozel: {
    label: "Sözel (TS)",
    pool: 550000,
    subjects: [
      { key: "edebiyat_sosyal1", label: "Edebiyat - Sosyal 1", total: 40, topics: ["Türk Edebiyatı", "Tarih-1", "Coğrafya-1"] },
      { key: "sosyal2", label: "Sosyal Bilimler 2", total: 40, topics: ["Tarih-2", "Coğrafya-2", "Felsefe Grubu", "Din/Diğer"] },
    ],
  },
  dil: {
    label: "Dil (YDT)",
    pool: 60000,
    subjects: [{ key: "ydt", label: "Yabancı Dil", total: 80, topics: ["Kelime Bilgisi", "Dil Bilgisi", "Paragraf-Anlam"] }],
  },
};

const TYT_SUBJECTS = [
  { key: "turkce", label: "Türkçe", total: 40, topics: ["Paragraf", "Anlam Bilgisi", "Dil Bilgisi", "Yazım-Noktalama"] },
  { key: "sosyal1", label: "Sosyal Bilimler", total: 20, topics: ["Tarih", "Coğrafya", "Felsefe", "Din Kültürü"] },
  { key: "matematik", label: "Temel Matematik", total: 40, topics: ["Sayılar", "Problemler", "Geometri", "Fonksiyonlar"] },
  { key: "fen", label: "Fen Bilimleri", total: 20, topics: ["Fizik", "Kimya", "Biyoloji"] },
];

const MONTHS_TO_DAYS = { "<3": 75, "3-6": 135, "6-9": 225, "9+": 300 };
const BACKEND_URL = "http://127.0.0.1:8000";
const PUAN_TURU_LABEL = { SAY: "Sayısal", EA: "Eşit Ağırlık", "SÖZ": "Sözel", "DİL": "Dil" };

const AUTH_STORAGE_KEY = "yksKocAuth";

function loadStoredAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const QUICK_TIPS = {
  TYT: [
    { subject: "Türkçe", tips: ["Paragraf sorularına ilk odaklan — en çok soru burada", "Sözcükte/cümlede anlam konuları kısa sürede yükselir", "Yazım-noktalama kuralları ezberle net kazandırır"] },
    { subject: "Matematik", tips: ["Problemler (yüzde, işçi, hareket) en yüksek soru ağırlığında", "Rasyonel sayılar ve bölme-bölünebilme hızlı pratikle biter", "Temel geometri (üçgen, açı) az konuyla çok soru getirir"] },
    { subject: "Fen Bilimleri", tips: ["Biyoloji genelde ezbere dayalı, hızlı net getirir", "Fizikte 'madde ve özellikleri' kısa ve garanti puanlıdır", "Kimyada 'kimyanın temel kanunları' az işlemle çözülür"] },
    { subject: "Sosyal Bilimler", tips: ["Coğrafyada harita-grafik yorumu pratikle hızlı yükselir", "Tarihte kronoloji yerine kavram/sebep-sonuç çalış", "Felsefe ünitesi az konu, yüksek geri dönüş sağlar"] },
  ],
  AYT: [
    { subject: "Matematik", tips: ["Fonksiyonlar ve türev en çok soru gelen konular", "Temel kavramlar (asal sayı, bölme) hızlı net kazandırır", "Problemler TYT ile ortak — tekrar burada zaman kazandırır"] },
    { subject: "Fizik", tips: ["Elektrik ve manyetizma soru yoğunluğu yüksek", "Vektörler-kuvvet konusu kısa sürede toparlanabilir"] },
    { subject: "Kimya", tips: ["Mol kavramı ve kimyasal hesaplamalar garanti puan alanı", "Karışımlar konusu az işlemle hızlı çözülür"] },
    { subject: "Biyoloji", tips: ["Genetik şifre ve DNA konuları sık soruluyor", "Bitki biyolojisi kısa ve ezbere dayalı, hızlı biter"] },
    { subject: "Edebiyat / Sosyal", tips: ["Edebi sanatlar ve dönemler pratikle hızlı yükselir", "Tarih-1 kronolojik akış yerine neden-sonuç ilişkisiyle çalış"] },
  ],
};

// Örnek/temsili veri — gerçek ÖSYM/YÖK Atlas taban puan ve sıralamalarını yansıtmaz, sadece arayüzü göstermek içindir.
const SAMPLE_UNIVERSITIES = [
  { id: "u1", name: "Boğaziçi Üniversitesi", city: "İstanbul", type: "Devlet", dept: "Bilgisayar Mühendisliği", puanTuru: "Sayısal", approxRank: 1500 },
  { id: "u2", name: "ODTÜ", city: "Ankara", type: "Devlet", dept: "Bilgisayar Mühendisliği", puanTuru: "Sayısal", approxRank: 2200 },
  { id: "u3", name: "İTÜ", city: "İstanbul", type: "Devlet", dept: "Bilgisayar Mühendisliği", puanTuru: "Sayısal", approxRank: 3100 },
  { id: "u4", name: "Koç Üniversitesi", city: "İstanbul", type: "Vakıf", dept: "Bilgisayar Mühendisliği", puanTuru: "Sayısal", approxRank: 4200 },
  { id: "u5", name: "Bilkent Üniversitesi", city: "Ankara", type: "Vakıf", dept: "Bilgisayar Mühendisliği", puanTuru: "Sayısal", approxRank: 5500 },
  { id: "u6", name: "Hacettepe Üniversitesi", city: "Ankara", type: "Devlet", dept: "Tıp", puanTuru: "Sayısal", approxRank: 6200 },
  { id: "u7", name: "Ege Üniversitesi", city: "İzmir", type: "Devlet", dept: "Tıp", puanTuru: "Sayısal", approxRank: 18000 },
  { id: "u8", name: "Marmara Üniversitesi", city: "İstanbul", type: "Devlet", dept: "Hukuk", puanTuru: "Eşit Ağırlık", approxRank: 14000 },
  { id: "u9", name: "Ankara Üniversitesi", city: "Ankara", type: "Devlet", dept: "Siyaset Bilimi", puanTuru: "Eşit Ağırlık", approxRank: 22000 },
  { id: "u10", name: "Galatasaray Üniversitesi", city: "İstanbul", type: "Devlet", dept: "İşletme", puanTuru: "Eşit Ağırlık", approxRank: 9500 },
  { id: "u11", name: "Sabancı Üniversitesi", city: "İstanbul", type: "Vakıf", dept: "Yönetim Bilimleri", puanTuru: "Eşit Ağırlık", approxRank: 12000 },
  { id: "u12", name: "İstanbul Üniversitesi", city: "İstanbul", type: "Devlet", dept: "Türk Dili ve Edebiyatı", puanTuru: "Sözel", approxRank: 30000 },
];

const EXAM_SESSIONS = [
  { label: "TYT (1. Oturum)", date: "2027-06-19" },
  { label: "AYT (2. Oturum)", date: "2027-06-20" },
  { label: "YDT (3. Oturum)", date: "2027-06-20" },
];

function clampNet(v, total) {
  if (v === "" || v === null) return "";
  const n = parseFloat(v);
  if (isNaN(n)) return "";
  return Math.max(0, Math.min(total, n));
}

function TextField({ label, value, onChange, width = 100, mono = true }) {
  return (
    <div>
      <label style={{ fontSize: 12, color: COLOR.textSecondary, fontWeight: 500 }}>{label}</label>
      <input
        type="number"
        min="0"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          display: "block",
          marginTop: 5,
          width,
          padding: "8px 10px",
          borderRadius: 7,
          border: `1.5px solid ${COLOR.borderStrong}`,
          background: COLOR.cardRaised,
          color: COLOR.textPrimary,
          fontFamily: mono ? "'IBM Plex Mono', monospace" : "'Inter', sans-serif",
          fontSize: 14,
        }}
      />
    </div>
  );
}

function NetInputRow({ label, total, value, onChange, targetValue, onTargetChange, showTarget }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 0", borderBottom: `1px solid ${COLOR.border}`, gap: 10 }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontFamily: "'Inter', sans-serif", fontSize: 14, fontWeight: 500, color: COLOR.textPrimary }}>{label}</div>
        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: COLOR.textMuted }}>{total} soru</div>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <div>
          {showTarget && <div style={{ fontSize: 9, color: COLOR.textMuted, textAlign: "center", marginBottom: 2 }}>MEVCUT</div>}
          <input
            type="number" min="0" max={total} step="0.25" value={value} placeholder="0"
            onChange={(e) => onChange(clampNet(e.target.value, total))}
            style={{ width: 64, textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", fontSize: 14, fontWeight: 500, color: COLOR.textPrimary, background: COLOR.cardRaised, border: `1.5px solid ${COLOR.borderStrong}`, borderRadius: 8, padding: "6px 8px", outline: "none" }}
          />
        </div>
        {showTarget && (
          <div>
            <div style={{ fontSize: 9, color: COLOR.textMuted, textAlign: "center", marginBottom: 2 }}>HEDEF</div>
            <input
              type="number" min="0" max={total} step="0.25" value={targetValue} placeholder="0"
              onChange={(e) => onTargetChange(clampNet(e.target.value, total))}
              style={{ width: 64, textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", fontSize: 14, fontWeight: 500, color: COLOR.bg, background: COLOR.textPrimary, border: `1.5px solid ${COLOR.textPrimary}`, borderRadius: 8, padding: "6px 8px", outline: "none" }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function StepDots({ step, setStep, maxReached }) {
  const labels = ["Netler", "Sıralama", "Öncelik", "Program"];
  return (
    <div style={{ display: "flex", gap: 6, marginBottom: 24 }}>
      {labels.map((l, i) => {
        const n = i + 1;
        const filled = n <= maxReached;
        const active = n === step;
        return (
          <button key={l} onClick={() => filled && setStep(n)} style={{ flex: 1, cursor: filled ? "pointer" : "default", background: "none", border: "none", padding: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
            <div style={{ width: 26, height: 26, borderRadius: "50%", border: `1.5px solid ${active || filled ? COLOR.textPrimary : COLOR.borderStrong}`, background: filled && !active ? COLOR.textPrimary : "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, fontWeight: 600, color: filled && !active ? COLOR.bg : COLOR.textPrimary }}>
              {n}
            </div>
            <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 11, color: active ? COLOR.textPrimary : COLOR.textSecondary, fontWeight: active ? 500 : 400 }}>{l}</span>
          </button>
        );
      })}
    </div>
  );
}

function cardStyle() {
  return { background: COLOR.card, border: `1px solid ${COLOR.border}`, borderRadius: 18, padding: "22px 24px" };
}
function buttonStyle() {
  return { fontFamily: "'Inter', sans-serif", fontSize: 14, fontWeight: 600, color: COLOR.bg, background: COLOR.textPrimary, border: "none", borderRadius: 999, padding: "12px 22px", cursor: "pointer" };
}
function ghostButtonStyle() {
  return { ...buttonStyle(), background: "transparent", color: COLOR.textPrimary, border: `1.5px solid ${COLOR.borderStrong}` };
}
function accentButtonStyle() {
  return { ...buttonStyle(), color: COLOR.accentText, background: COLOR.accent };
}

function NavBar({ section, setSection }) {
  const items = [
    { key: "anasayfa", label: "Anasayfa" },
    { key: "koc", label: "Koç Programı" },
    { key: "hesaplama", label: "Net Hesaplama" },
    { key: "ipuclari", label: "Hızlı İpuçları" },
    { key: "konudagilimi", label: "Konu Dağılımı" },
    { key: "universiteler", label: "Üniversiteler" },
    { key: "istatistikler", label: "İstatistikler" },
    { key: "tercih", label: "Tercih Listem" },
    { key: "sayac", label: "Sayaç" },
    { key: "hesabim", label: "Hesabım" },
  ];
  return (
    <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
      {items.map((it) => {
        const active = section === it.key;
        return (
          <button key={it.key} onClick={() => setSection(it.key)}
            style={{ fontFamily: "'Inter', sans-serif", fontSize: 12.5, fontWeight: 600, padding: "8px 14px", borderRadius: 999, cursor: "pointer", border: "none", transition: "background 0.15s ease, color 0.15s ease",
              background: active ? COLOR.accent : "transparent", color: active ? COLOR.accentText : COLOR.textSecondary }}>
            {it.label}
          </button>
        );
      })}
    </div>
  );
}

function NetHesaplama({ track, onImport, setSection }) {
  const subjects = [...TYT_SUBJECTS.map((s) => ({ ...s, section: "TYT" })), ...TRACKS[track].subjects.map((s) => ({ ...s, section: "AYT" }))];
  const [answers, setAnswers] = useState({});
  const [year, setYear] = useState("2025");

  function setVal(key, field, val) {
    setAnswers((p) => ({ ...p, [key]: { ...p[key], [field]: val } }));
  }

  function netFor(s) {
    const a = answers[s.key] || {};
    const dogru = Math.min(s.total, Math.max(0, Number(a.dogru) || 0));
    const yanlisMax = Math.max(0, s.total - dogru);
    const yanlis = Math.min(yanlisMax, Math.max(0, Number(a.yanlis) || 0));
    const net = Math.max(0, dogru - yanlis / 4);
    return { dogru, yanlis, net };
  }

  const totalNet = subjects.reduce((sum, s) => sum + netFor(s).net, 0);
  const totalMax = subjects.reduce((sum, s) => sum + s.total, 0);
  const ratio = totalMax ? totalNet / totalMax : 0;
  const pool = TRACKS[track].pool;
  const approxRank = Math.max(1, Math.round(Math.pow(Math.max(0, 1 - ratio), 2.2) * pool));

  function downloadImage() {
    const canvas = document.createElement("canvas");
    canvas.width = 640; canvas.height = 360;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#0A0A0A"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#3D3D3D"; ctx.lineWidth = 1.5; ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);
    ctx.fillStyle = "#9C9C99"; ctx.font = "13px sans-serif"; ctx.fillText(`YKS Koçu — ${year} Net Sonucu`, 40, 56);
    ctx.fillStyle = "#F2F2F0"; ctx.font = "600 44px serif"; ctx.fillText(`${totalNet.toFixed(2)} net`, 40, 150);
    ctx.fillStyle = "#9C9C99"; ctx.font = "14px sans-serif"; ctx.fillText(`${TRACKS[track].label} · Tahmini sıralama: ~${approxRank.toLocaleString("tr-TR")}`, 40, 190);
    ctx.fillStyle = "#5E5E5B"; ctx.font = "11px sans-serif"; ctx.fillText("Yaklaşık tahmin — resmi ÖSYM verisi değildir.", 40, 320);
    const link = document.createElement("a");
    link.download = `yks-net-sonucu-${year}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  function handleImport() {
    const tyt = {}, ayt = {};
    TYT_SUBJECTS.forEach((s) => { tyt[s.key] = netFor(s).net.toFixed(2); });
    TRACKS[track].subjects.forEach((s) => { ayt[s.key] = netFor(s).net.toFixed(2); });
    onImport(tyt, ayt);
    setSection("koc");
  }

  return (
    <div>
      <div style={{ ...cardStyle(), marginBottom: 14 }}>
        <label style={{ fontSize: 12, color: COLOR.textSecondary, fontWeight: 500 }}>Karşılaştırma yılı</label>
        <select value={year} onChange={(e) => setYear(e.target.value)}
          style={{ display: "block", marginTop: 6, marginBottom: 12, width: "100%", padding: "9px 10px", borderRadius: 10, border: `1.5px solid ${COLOR.borderStrong}`, background: COLOR.cardRaised, color: COLOR.textPrimary, fontSize: 14 }}>
          {["2022", "2023", "2024", "2025"].map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <div style={{ fontSize: 11, color: COLOR.textMuted, marginBottom: 12, lineHeight: 1.5 }}>
          Yıl seçimi, o yılın soru zorluğu/sıralama dağılımı gerçek ÖSYM verisiyle kalibre edilmediği için şu an sadece etikette görünüyor — sıralama tahmini yine yaklaşık formülle hesaplanıyor.
        </div>
        <div style={{ fontSize: 13, color: COLOR.textSecondary, marginBottom: 10 }}>
          Her ders için doğru ve yanlış sayını gir, net otomatik hesaplanır. <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: COLOR.textPrimary }}>net = doğru − yanlış / 4</span>
        </div>
        {subjects.map((s) => {
          const { dogru, yanlis, net } = netFor(s);
          return (
            <div key={s.key + s.section} style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", padding: "10px 0", borderBottom: `1px solid ${COLOR.border}`, gap: 10 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13.5, fontWeight: 500, color: COLOR.textPrimary }}>{s.label}</div>
                <div style={{ fontSize: 10.5, fontFamily: "'IBM Plex Mono', monospace", color: COLOR.textMuted }}>{s.section} · {s.total} soru</div>
              </div>
              <TextField label="Doğru" width={56} value={answers[s.key]?.dogru ?? ""} onChange={(v) => setVal(s.key, "dogru", v)} />
              <TextField label="Yanlış" width={56} value={answers[s.key]?.yanlis ?? ""} onChange={(v) => setVal(s.key, "yanlis", v)} />
              <div style={{ textAlign: "right", minWidth: 54 }}>
                <div style={{ fontSize: 9, color: COLOR.textMuted, marginBottom: 2 }}>NET</div>
                <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 15, fontWeight: 600, color: COLOR.textPrimary }}>{net.toFixed(2)}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ ...cardStyle(), textAlign: "center", marginBottom: 14 }}>
        <div style={{ fontSize: 12, color: COLOR.textSecondary }}>Toplam net</div>
        <div style={{ fontFamily: "'Sora', sans-serif", fontSize: 32, fontWeight: 600, color: COLOR.textPrimary }}>{totalNet.toFixed(2)}</div>
        <div style={{ fontSize: 12, color: COLOR.textSecondary, marginTop: 8 }}>Tahmini sıralama ({year})</div>
        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 18, fontWeight: 600, color: COLOR.textPrimary }}>~{approxRank.toLocaleString("tr-TR")}</div>
      </div>

      <div style={{ display: "flex", gap: 10, marginBottom: 10 }}>
        <button onClick={downloadImage} style={{ ...ghostButtonStyle(), flex: 1 }}>Sonucu Görsel Olarak İndir</button>
        <button onClick={handleImport} style={{ ...buttonStyle(), flex: 1 }}>Koç Programı'na Aktar</button>
      </div>
    </div>
  );
}

function HizliIpuclari() {
  return (
    <div>
      <div style={{ ...cardStyle(), marginBottom: 14 }}>
        <div style={{ fontSize: 12.5, color: COLOR.textSecondary, lineHeight: 1.6 }}>
          Az konuyla çok soru getiren, kısa sürede net yükselten başlıklar. Sınav yaklaştıysa önce buradan çalış.
        </div>
      </div>
      {Object.entries(QUICK_TIPS).map(([section, subjects]) => (
        <div key={section} style={{ marginBottom: 14 }}>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, letterSpacing: 1.5, color: COLOR.textMuted, textTransform: "uppercase", marginBottom: 8 }}>{section}</div>
          {subjects.map((s) => (
            <div key={s.subject} style={{ ...cardStyle(), marginBottom: 10 }}>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: COLOR.textPrimary, marginBottom: 8 }}>{s.subject}</div>
              {s.tips.map((t, i) => (
                <div key={i} style={{ display: "flex", gap: 8, fontSize: 12.5, color: COLOR.textSecondary, marginBottom: 6, lineHeight: 1.5 }}>
                  <span style={{ color: COLOR.textPrimary }}>—</span>
                  <span>{t}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function konuToplam(konu) {
  return konu.yillar.reduce((a, b) => a + b, 0);
}

function KonuDagilimi() {
  const [sinav, setSinav] = useState("tyt");
  const dagilim = sinav === "tyt" ? TYT_TOPIC_DAGILIMI : AYT_TOPIC_DAGILIMI;
  const subjectKeys = Object.keys(dagilim);
  const [subjectKey, setSubjectKey] = useState(subjectKeys[0]);

  const subject = dagilim[subjectKey] || dagilim[subjectKeys[0]];
  const years = sinav === "tyt" ? TYT_YEARS : subject.years;
  const sorted = [...subject.konular].sort((a, b) => konuToplam(b) - konuToplam(a));
  const maxToplam = Math.max(...sorted.map(konuToplam));

  function selectSinav(next) {
    setSinav(next);
    const firstKey = Object.keys(next === "tyt" ? TYT_TOPIC_DAGILIMI : AYT_TOPIC_DAGILIMI)[0];
    setSubjectKey(firstKey);
  }

  return (
    <div>
      <div style={{ ...cardStyle(), marginBottom: 14, fontSize: 12, color: COLOR.textSecondary, lineHeight: 1.6 }}>
        {years[0]}-{years[years.length - 1]} yılları arasında {sinav.toUpperCase()}'de hangi konudan kaç soru geldiğini gösterir. En çok soru gelen konular üstte — sınırlı zamanın varsa önce onlara odaklan.
        <div style={{ marginTop: 6, fontSize: 11, color: COLOR.textMuted }}>
          Kaynak: MEB Reyhanlı Şht. Fatih Kara Anadolu Lisesi Rehberlik Servisi'nin derlediği yıllara göre soru dağılımı belgesi. Kaynaktaki birkaç konuda satır toplamlarında ufak (1-2 soruluk) tutarsızlıklar tespit edildi; böyle durumlarda yıllık değerler esas alındı, birebir kesinlik gerekiyorsa orijinal belgeyle karşılaştır.
        </div>
      </div>

      <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
        {["tyt", "ayt"].map((s) => (
          <button key={s} onClick={() => selectSinav(s)}
            style={{ ...ghostButtonStyle(), padding: "7px 16px", fontSize: 12.5, background: sinav === s ? COLOR.accent : "transparent", color: sinav === s ? COLOR.accentText : COLOR.textSecondary, border: sinav === s ? "none" : `1.5px solid ${COLOR.borderStrong}` }}>
            {s.toUpperCase()}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
        {subjectKeys.map((key) => (
          <button key={key} onClick={() => setSubjectKey(key)}
            style={{ fontFamily: "'Inter', sans-serif", fontSize: 12, fontWeight: 600, padding: "7px 14px", borderRadius: 999, cursor: "pointer", border: "none",
              background: subjectKey === key ? COLOR.textPrimary : COLOR.card, color: subjectKey === key ? COLOR.bg : COLOR.textSecondary }}>
            {dagilim[key].label}
          </button>
        ))}
      </div>

      <div style={{ ...cardStyle(), marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 16 }}>
          <div style={{ fontFamily: "'Sora', sans-serif", fontSize: 17, fontWeight: 700, color: COLOR.textPrimary }}>{subject.label}</div>
          <div style={{ fontSize: 11, color: COLOR.textMuted }}>{subject.soruSayisi ? `Yıllık ${subject.soruSayisi} soru` : "Yıllık soru sayısı değişken"}</div>
        </div>
        {sorted.map((k) => {
          const toplam = konuToplam(k);
          const widthPct = maxToplam ? (toplam / maxToplam) * 100 : 0;
          return (
            <div key={k.konu} style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 4, gap: 10 }}>
                <span style={{ color: COLOR.textPrimary }}>{k.konu}</span>
                <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: COLOR.textSecondary, flexShrink: 0 }}>{toplam}</span>
              </div>
              <div style={{ height: 8, borderRadius: 4, background: COLOR.border, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${widthPct}%`, borderRadius: 4, background: COLOR.accent }} />
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ ...cardStyle(), overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead>
            <tr>
              <th style={{ textAlign: "left", padding: "6px 8px", color: COLOR.textMuted, fontWeight: 500, borderBottom: `1px solid ${COLOR.border}`, whiteSpace: "nowrap" }}>Konu</th>
              {years.map((y) => (
                <th key={y} style={{ textAlign: "right", padding: "6px 8px", color: COLOR.textMuted, fontWeight: 500, borderBottom: `1px solid ${COLOR.border}`, whiteSpace: "nowrap" }}>{y}</th>
              ))}
              <th style={{ textAlign: "right", padding: "6px 8px", color: COLOR.textMuted, fontWeight: 500, borderBottom: `1px solid ${COLOR.border}`, whiteSpace: "nowrap" }}>Toplam</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((k) => (
              <tr key={k.konu}>
                <td style={{ padding: "6px 8px", color: COLOR.textPrimary, borderBottom: `1px solid ${COLOR.border}` }}>{k.konu}</td>
                {k.yillar.map((v, i) => (
                  <td key={i} style={{ padding: "6px 8px", textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", color: v ? COLOR.textPrimary : COLOR.textMuted, borderBottom: `1px solid ${COLOR.border}` }}>{v || "–"}</td>
                ))}
                <td style={{ padding: "6px 8px", textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600, color: COLOR.textPrimary, borderBottom: `1px solid ${COLOR.border}` }}>{konuToplam(k)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function useCountdown(targetDate) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const diff = Math.max(0, new Date(targetDate).getTime() - now);
  const gun = Math.floor(diff / 86400000);
  const saat = Math.floor((diff % 86400000) / 3600000);
  const dakika = Math.floor((diff % 3600000) / 60000);
  const saniye = Math.floor((diff % 60000) / 1000);
  return { gun, saat, dakika, saniye };
}

function Sayac({ examDate, setExamDate }) {
  const nearest = EXAM_SESSIONS[0];
  const { gun, saat, dakika, saniye } = useCountdown(examDate || nearest.date);

  return (
    <div>
      <div style={{ ...cardStyle(), textAlign: "center", marginBottom: 16 }}>
        <div style={{ fontSize: 12, color: COLOR.textSecondary, marginBottom: 10 }}>Sınava kalan süre</div>
        <div style={{ display: "flex", justifyContent: "center", gap: 14 }}>
          {[["gün", gun], ["saat", saat], ["dakika", dakika], ["saniye", saniye]].map(([label, val]) => (
            <div key={label}>
              <div style={{ fontFamily: "'Sora', sans-serif", fontSize: 30, fontWeight: 600, color: COLOR.textPrimary }}>{String(val).padStart(2, "0")}</div>
              <div style={{ fontSize: 10, color: COLOR.textMuted, textTransform: "uppercase", letterSpacing: 1 }}>{label}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ ...cardStyle(), marginBottom: 16 }}>
        <label style={{ fontSize: 12, color: COLOR.textSecondary, fontWeight: 500 }}>Sınav tarihini ayarla</label>
        <input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)}
          style={{ display: "block", marginTop: 6, width: "100%", padding: "9px 10px", borderRadius: 10, border: `1.5px solid ${COLOR.borderStrong}`, background: COLOR.cardRaised, color: COLOR.textPrimary, fontFamily: "'IBM Plex Mono', monospace", fontSize: 14 }} />
        <div style={{ fontSize: 11, color: COLOR.textMuted, marginTop: 8, lineHeight: 1.5 }}>Kesin oturum tarihleri ÖSYM tarafından açıklandığında burayı güncelle; şimdilik tahmini bir tarih girildi.</div>
      </div>

      <div style={cardStyle()}>
        <div style={{ fontSize: 13, fontWeight: 600, color: COLOR.textPrimary, marginBottom: 10 }}>Sınav Oturumları</div>
        {EXAM_SESSIONS.map((s) => (
          <div key={s.label} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: `1px solid ${COLOR.border}`, fontSize: 13 }}>
            <span style={{ color: COLOR.textPrimary }}>{s.label}</span>
            <span style={{ fontFamily: "'IBM Plex Mono', monospace", color: COLOR.textSecondary }}>{s.date}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function normalizeApiResult(r) {
  return {
    id: String(r.kilavuz_kodu),
    name: r.universite,
    city: r.il,
    type: r.universite_turu === "DEVLET" ? "Devlet" : "Vakıf",
    dept: r.program,
    puanTuru: PUAN_TURU_LABEL[r.puan_turu] || r.puan_turu,
    approxRank: r.basari_sirasi,
    live: true,
  };
}

function TrendLineChart({ title, subtitle, points, formatValue }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const valid = points.filter((p) => p.value != null && p.value !== 0);

  const W = 560;
  const H = 150;
  const padX = 10;
  const padTop = 18;
  const padBottom = 26;

  if (valid.length < 2) {
    return (
      <div style={{ marginBottom: 4 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: COLOR.textPrimary, marginBottom: 4 }}>{title}</div>
        <div style={{ fontSize: 11.5, color: COLOR.textMuted }}>Grafik için yeterli geçmiş veri yok.</div>
      </div>
    );
  }

  const values = valid.map((p) => p.value);
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (min === max) { min -= 1; max += 1; }
  const range = max - min;

  const xFor = (i) => padX + (i / (valid.length - 1)) * (W - padX * 2);
  const yFor = (v) => padTop + (1 - (v - min) / range) * (H - padTop - padBottom);

  const linePath = valid.map((p, i) => `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(1)} ${yFor(p.value).toFixed(1)}`).join(" ");
  const lastIdx = valid.length - 1;
  const hovered = hoverIdx != null ? valid[hoverIdx] : null;

  return (
    <div style={{ marginBottom: 4 }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: COLOR.textPrimary, marginBottom: subtitle ? 2 : 8 }}>{title}</div>
      {subtitle && <div style={{ fontSize: 10.5, color: COLOR.textMuted, marginBottom: 8 }}>{subtitle}</div>}
      <div style={{ position: "relative" }}>
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ width: "100%", height: "auto", display: "block", overflow: "visible" }}>
          <line x1={padX} x2={W - padX} y1={yFor(max)} y2={yFor(max)} stroke={COLOR.border} strokeWidth="1" />
          <line x1={padX} x2={W - padX} y1={yFor(min)} y2={yFor(min)} stroke={COLOR.border} strokeWidth="1" />
          <text x={padX} y={yFor(max) - 6} fontSize="10" fill={COLOR.textMuted} fontFamily="'IBM Plex Mono', monospace">{formatValue(max)}</text>
          <text x={padX} y={yFor(min) + 16} fontSize="10" fill={COLOR.textMuted} fontFamily="'IBM Plex Mono', monospace">{formatValue(min)}</text>
          <path d={linePath} fill="none" stroke={COLOR.accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {valid.map((p, i) => (
            <g key={p.yil} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx((h) => (h === i ? null : h))} style={{ cursor: "pointer" }}>
              <circle cx={xFor(i)} cy={yFor(p.value)} r="12" fill="transparent" />
              <circle cx={xFor(i)} cy={yFor(p.value)} r="4" fill={COLOR.accent} stroke={COLOR.card} strokeWidth="2" />
            </g>
          ))}
        </svg>
        <div style={{
          position: "absolute", left: `${(xFor(lastIdx) / W) * 100}%`, top: `${(yFor(valid[lastIdx].value) / H) * 100}%`,
          transform: "translate(-100%, -140%)", fontSize: 11, fontWeight: 600, color: COLOR.textPrimary,
          fontFamily: "'IBM Plex Mono', monospace", whiteSpace: "nowrap", pointerEvents: "none",
        }}>
          {valid[lastIdx].yil}: {formatValue(valid[lastIdx].value)}
        </div>
        {hovered && hoverIdx !== lastIdx && (
          <div style={{
            position: "absolute", left: `${(xFor(hoverIdx) / W) * 100}%`, top: `${(yFor(hovered.value) / H) * 100}%`,
            transform: "translate(-50%, -140%)", background: COLOR.textPrimary, color: COLOR.bg,
            fontSize: 11, fontWeight: 600, padding: "3px 7px", borderRadius: 6, whiteSpace: "nowrap", pointerEvents: "none",
            fontFamily: "'IBM Plex Mono', monospace",
          }}>
            {hovered.yil}: {formatValue(hovered.value)}
          </div>
        )}
      </div>
    </div>
  );
}

function ProgramDetayKart({ kilavuzKodu }) {
  const [detay, setDetay] = useState(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    fetch(`${BACKEND_URL}/program/${kilavuzKodu}`)
      .then((res) => { if (!res.ok) throw new Error("backend error"); return res.json(); })
      .then((data) => { if (!cancelled) { setDetay(data); setStatus("ok"); } })
      .catch(() => { if (!cancelled) setStatus("error"); });
    return () => { cancelled = true; };
  }, [kilavuzKodu]);

  if (status === "loading") {
    return <div style={{ fontSize: 12, color: COLOR.textSecondary, padding: "10px 2px" }}>Detaylar yükleniyor…</div>;
  }
  if (status === "error" || !detay) {
    return <div style={{ fontSize: 12, color: COLOR.textSecondary, padding: "10px 2px" }}>Detaylar alınamadı.</div>;
  }

  return (
    <div style={{ paddingTop: 10 }}>
      <div style={{ display: "flex", gap: 20, marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 10, color: COLOR.textMuted, textTransform: "uppercase" }}>Taban Puan</div>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 16, fontWeight: 600, color: COLOR.textPrimary }}>
            {detay.min_puan ? Number(detay.min_puan).toFixed(2) : "—"}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 10, color: COLOR.textMuted, textTransform: "uppercase" }}>Kontenjan</div>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 16, fontWeight: 600, color: COLOR.textPrimary }}>
            {detay.kontenjan ?? "—"}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 10, color: COLOR.textMuted, textTransform: "uppercase" }}>Başarı Sırası</div>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 16, fontWeight: 600, color: COLOR.textPrimary }}>
            {detay.basari_sirasi ? Number(detay.basari_sirasi).toLocaleString("tr-TR") : "—"}
          </div>
        </div>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
        <thead>
          <tr>
            {["Yıl", "Başarı Sırası", "Taban Puan", "Kontenjan"].map((h) => (
              <th key={h} style={{ textAlign: "left", padding: "4px 6px", color: COLOR.textMuted, fontWeight: 500, borderBottom: `1px solid ${COLOR.border}` }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(detay.gecmis_yillar || []).map((y) => (
            <tr key={y.yil}>
              <td style={{ padding: "4px 6px", color: COLOR.textPrimary, fontFamily: "'IBM Plex Mono', monospace" }}>{y.yil ?? "—"}</td>
              <td style={{ padding: "4px 6px", color: COLOR.textPrimary, fontFamily: "'IBM Plex Mono', monospace" }}>{y.basari_sirasi ? Number(y.basari_sirasi).toLocaleString("tr-TR") : "—"}</td>
              <td style={{ padding: "4px 6px", color: COLOR.textPrimary, fontFamily: "'IBM Plex Mono', monospace" }}>{y.min_puan ? Number(y.min_puan).toFixed(2) : "—"}</td>
              <td style={{ padding: "4px 6px", color: COLOR.textPrimary, fontFamily: "'IBM Plex Mono', monospace" }}>{y.kontenjan ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ marginTop: 18, paddingTop: 16, borderTop: `1px solid ${COLOR.border}`, display: "flex", flexDirection: "column", gap: 20 }}>
        <TrendLineChart
          title="Başarı Sırası Trendi"
          subtitle="Küçük değer = daha yüksek rekabet"
          points={[...(detay.gecmis_yillar || [])].reverse().map((y) => ({ yil: y.yil, value: y.basari_sirasi }))}
          formatValue={(v) => Number(v).toLocaleString("tr-TR")}
        />
        <TrendLineChart
          title="Taban Puan Trendi"
          points={[...(detay.gecmis_yillar || [])].reverse().map((y) => ({ yil: y.yil, value: y.min_puan }))}
          formatValue={(v) => Number(v).toFixed(2)}
        />
      </div>
    </div>
  );
}

function Istatistikler() {
  const [universiteQuery, setUniversiteQuery] = useState("");
  const [bolumQuery, setBolumQuery] = useState("");
  const [ilQuery, setIlQuery] = useState("");
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState("idle");
  const [hata, setHata] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [sortKey, setSortKey] = useState("basari_sirasi");

  const hasQuery = universiteQuery.trim().length >= 2 || bolumQuery.trim().length >= 2 || ilQuery.trim().length >= 2;

  useEffect(() => {
    if (!hasQuery) {
      setResults([]);
      setStatus("idle");
      setHata("");
      return;
    }
    setStatus("loading");
    const id = setTimeout(() => {
      const params = new URLSearchParams({ limit: "300" });
      if (universiteQuery.trim()) params.set("universite", universiteQuery.trim());
      if (bolumQuery.trim()) params.set("bolum", bolumQuery.trim());
      if (ilQuery.trim()) params.set("il", ilQuery.trim());
      fetch(`${BACKEND_URL}/universite-ara?${params.toString()}`)
        .then((res) => { if (!res.ok) throw new Error("backend error"); return res.json(); })
        .then((data) => {
          setResults(data.results || []);
          setHata(data.hata ? `Tam eşleşme bulunamadı (${data.hata}).` : "");
          setStatus("live");
        })
        .catch(() => { setResults([]); setStatus("offline"); });
    }, 400);
    return () => clearTimeout(id);
  }, [universiteQuery, bolumQuery, ilQuery, hasQuery]);

  const enriched = results.map((r) => {
    const hist = r.gecmis_yillar || [];
    const onceki = hist.find((y) => y.basari_sirasi != null);
    let yon = null;
    let delta = null;
    if (onceki && r.basari_sirasi != null) {
      delta = r.basari_sirasi - onceki.basari_sirasi;
      yon = delta < 0 ? "zorlasiyor" : delta > 0 ? "kolaylasiyor" : "sabit";
    }
    return { ...r, id: String(r.kilavuz_kodu), _yon: yon, _delta: delta };
  });

  const sorted = [...enriched].sort((a, b) => {
    if (sortKey === "basari_sirasi") return (a.basari_sirasi ?? Infinity) - (b.basari_sirasi ?? Infinity);
    if (sortKey === "min_puan") return (b.min_puan ?? 0) - (a.min_puan ?? 0);
    return 0;
  });

  return (
    <div>
      <div style={{ ...cardStyle(), marginBottom: 14, fontSize: 12, color: COLOR.textSecondary, lineHeight: 1.6 }}>
        {status === "live" && <span>Canlı YÖK Atlas verisiyle karşılaştırma. Bir satırın "Grafik" butonuna basarak 4 yıllık trendi görebilirsin.</span>}
        {status === "loading" && <span>Aranıyor…</span>}
        {status === "idle" && <span>Üniversite, bölüm veya şehir alanlarından istediğine (en az 2 harf) yazarak karşılaştırma tablosunu oluştur.</span>}
        {status === "offline" && <span>Backend'e ulaşılamadı. Yerel backend'in ({BACKEND_URL}) çalıştığından emin ol.</span>}
        {hata && <div style={{ marginTop: 6, color: COLOR.negative }}>{hata}</div>}
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
        <input placeholder="Üniversite" value={universiteQuery} onChange={(e) => setUniversiteQuery(e.target.value)}
          style={{ flex: "1 1 150px", padding: "9px 10px", borderRadius: 10, border: `1.5px solid ${COLOR.borderStrong}`, background: COLOR.cardRaised, color: COLOR.textPrimary, fontSize: 13 }} />
        <input placeholder="Bölüm" value={bolumQuery} onChange={(e) => setBolumQuery(e.target.value)}
          style={{ flex: "1 1 150px", padding: "9px 10px", borderRadius: 10, border: `1.5px solid ${COLOR.borderStrong}`, background: COLOR.cardRaised, color: COLOR.textPrimary, fontSize: 13 }} />
        <input placeholder="Şehir" value={ilQuery} onChange={(e) => setIlQuery(e.target.value)}
          style={{ flex: "1 1 110px", padding: "9px 10px", borderRadius: 10, border: `1.5px solid ${COLOR.borderStrong}`, background: COLOR.cardRaised, color: COLOR.textPrimary, fontSize: 13 }} />
      </div>

      {sorted.length === 0 && status !== "loading" && (
        <div style={{ ...cardStyle(), textAlign: "center", color: COLOR.textMuted, fontSize: 13 }}>
          {hasQuery ? "Sonuç bulunamadı." : "Karşılaştırmak için yukarıdan ara."}
        </div>
      )}

      {sorted.length > 0 && (
        <div style={{ ...cardStyle(), padding: 0, overflow: "hidden" }}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", padding: "10px 14px", color: COLOR.textMuted, fontWeight: 500, borderBottom: `1px solid ${COLOR.border}` }}>Üniversite / Bölüm</th>
                  <th onClick={() => setSortKey("min_puan")} style={{ textAlign: "right", padding: "10px 14px", color: sortKey === "min_puan" ? COLOR.accent : COLOR.textMuted, fontWeight: 500, borderBottom: `1px solid ${COLOR.border}`, cursor: "pointer", whiteSpace: "nowrap" }}>Taban Puan</th>
                  <th onClick={() => setSortKey("basari_sirasi")} style={{ textAlign: "right", padding: "10px 14px", color: sortKey === "basari_sirasi" ? COLOR.accent : COLOR.textMuted, fontWeight: 500, borderBottom: `1px solid ${COLOR.border}`, cursor: "pointer", whiteSpace: "nowrap" }}>Başarı Sırası</th>
                  <th style={{ textAlign: "right", padding: "10px 14px", color: COLOR.textMuted, fontWeight: 500, borderBottom: `1px solid ${COLOR.border}`, whiteSpace: "nowrap" }}>Yıllık Değişim</th>
                  <th style={{ padding: "10px 14px", borderBottom: `1px solid ${COLOR.border}` }}></th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((r) => (
                  <Fragment key={r.id}>
                    <tr style={{ borderBottom: selectedId === r.id ? "none" : `1px solid ${COLOR.border}` }}>
                      <td style={{ padding: "10px 14px" }}>
                        <div style={{ fontWeight: 600, color: COLOR.textPrimary }}>{r.universite}</div>
                        <div style={{ fontSize: 11, color: COLOR.textSecondary, marginTop: 1 }}>{r.program} · {r.il}</div>
                      </td>
                      <td style={{ padding: "10px 14px", textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", color: COLOR.textPrimary }}>
                        {r.min_puan ? Number(r.min_puan).toFixed(2) : "—"}
                      </td>
                      <td style={{ padding: "10px 14px", textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", color: COLOR.textPrimary }}>
                        {r.basari_sirasi ? Number(r.basari_sirasi).toLocaleString("tr-TR") : "—"}
                      </td>
                      <td style={{ padding: "10px 14px", textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5 }}>
                        {r._yon === "zorlasiyor" && <span style={{ color: COLOR.negative }}>▲ {Math.abs(r._delta).toLocaleString("tr-TR")}</span>}
                        {r._yon === "kolaylasiyor" && <span style={{ color: COLOR.positive }}>▼ {Math.abs(r._delta).toLocaleString("tr-TR")}</span>}
                        {r._yon === "sabit" && <span style={{ color: COLOR.textMuted }}>— sabit</span>}
                        {r._yon == null && <span style={{ color: COLOR.textMuted }}>—</span>}
                      </td>
                      <td style={{ padding: "10px 14px", textAlign: "right" }}>
                        <button onClick={() => setSelectedId(selectedId === r.id ? null : r.id)} style={{ ...ghostButtonStyle(), padding: "6px 12px", fontSize: 11.5 }}>
                          {selectedId === r.id ? "Kapat" : "Grafik"}
                        </button>
                      </td>
                    </tr>
                    {selectedId === r.id && (
                      <tr style={{ borderBottom: `1px solid ${COLOR.border}` }}>
                        <td colSpan={5} style={{ padding: "0 14px 18px" }}>
                          <ProgramDetayKart kilavuzKodu={r.id} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function Universiteler({ tercihList, addToTercih }) {
  const [universiteQuery, setUniversiteQuery] = useState("");
  const [bolumQuery, setBolumQuery] = useState("");
  const [ilQuery, setIlQuery] = useState("");
  const [puanFilter, setPuanFilter] = useState("Hepsi");
  const [liveResults, setLiveResults] = useState(null);
  const [status, setStatus] = useState("idle");
  const [hata, setHata] = useState("");
  const [openDetayId, setOpenDetayId] = useState(null);

  const hasQuery = universiteQuery.trim().length >= 2 || bolumQuery.trim().length >= 2 || ilQuery.trim().length >= 2;

  useEffect(() => {
    if (!hasQuery) {
      setLiveResults(null);
      setStatus("idle");
      setHata("");
      return;
    }
    setStatus("loading");
    const id = setTimeout(() => {
      const params = new URLSearchParams({ limit: "300" });
      if (universiteQuery.trim()) params.set("universite", universiteQuery.trim());
      if (bolumQuery.trim()) params.set("bolum", bolumQuery.trim());
      if (ilQuery.trim()) params.set("il", ilQuery.trim());
      fetch(`${BACKEND_URL}/universite-ara?${params.toString()}`)
        .then((res) => { if (!res.ok) throw new Error("backend error"); return res.json(); })
        .then((data) => {
          setLiveResults((data.results || []).map(normalizeApiResult));
          setHata(data.hata ? `Tam eşleşme bulunamadı (${data.hata}).` : "");
          setStatus("live");
        })
        .catch(() => { setLiveResults(null); setStatus("offline"); });
    }, 400);
    return () => clearTimeout(id);
  }, [universiteQuery, bolumQuery, ilQuery, hasQuery]);

  const baseList = liveResults || SAMPLE_UNIVERSITIES;
  const filtered = baseList
    .filter((u) => puanFilter === "Hepsi" || u.puanTuru === puanFilter)
    .filter((u) => liveResults || (
      (!universiteQuery.trim() || u.name.toLowerCase().includes(universiteQuery.trim().toLowerCase())) &&
      (!bolumQuery.trim() || u.dept.toLowerCase().includes(bolumQuery.trim().toLowerCase())) &&
      (!ilQuery.trim() || u.city.toLowerCase().includes(ilQuery.trim().toLowerCase()))
    ))
    .sort((a, b) => (a.approxRank || 999999) - (b.approxRank || 999999));

  return (
    <div>
      <div style={{ ...cardStyle(), marginBottom: 14, fontSize: 12, color: COLOR.textSecondary, lineHeight: 1.6 }}>
        {status === "live" && <span>Canlı YÖK Atlas verisi gösteriliyor.</span>}
        {status === "loading" && <span>Aranıyor…</span>}
        {(status === "idle" || status === "offline") && (
          <span>
            {status === "offline" ? "Backend'e ulaşılamadı, " : ""}
            Örnek/temsili veri gösteriliyor. Yerel backend'in ({BACKEND_URL}) çalıştığından emin olup üniversite, bölüm ve şehir alanlarından istediğine (en az 2 harf) yazarak canlı arama yapabilirsin.
          </span>
        )}
        {hata && <div style={{ marginTop: 6, color: "#D9695C" }}>{hata}</div>}
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
        <input placeholder="Üniversite" value={universiteQuery} onChange={(e) => setUniversiteQuery(e.target.value)}
          style={{ flex: "1 1 150px", padding: "9px 10px", borderRadius: 10, border: `1.5px solid ${COLOR.borderStrong}`, background: COLOR.cardRaised, color: COLOR.textPrimary, fontSize: 13 }} />
        <input placeholder="Bölüm" value={bolumQuery} onChange={(e) => setBolumQuery(e.target.value)}
          style={{ flex: "1 1 150px", padding: "9px 10px", borderRadius: 10, border: `1.5px solid ${COLOR.borderStrong}`, background: COLOR.cardRaised, color: COLOR.textPrimary, fontSize: 13 }} />
        <input placeholder="Şehir" value={ilQuery} onChange={(e) => setIlQuery(e.target.value)}
          style={{ flex: "1 1 110px", padding: "9px 10px", borderRadius: 10, border: `1.5px solid ${COLOR.borderStrong}`, background: COLOR.cardRaised, color: COLOR.textPrimary, fontSize: 13 }} />
        <select value={puanFilter} onChange={(e) => setPuanFilter(e.target.value)}
          style={{ padding: "9px 10px", borderRadius: 10, border: `1.5px solid ${COLOR.borderStrong}`, background: COLOR.cardRaised, color: COLOR.textPrimary, fontSize: 13 }}>
          {["Hepsi", "Sayısal", "Eşit Ağırlık", "Sözel", "Dil"].map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      {filtered.map((u) => {
        const added = tercihList.some((t) => t.id === u.id);
        const detayAcik = openDetayId === u.id;
        return (
          <div key={u.id} style={{ ...cardStyle(), marginBottom: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: COLOR.textPrimary }}>{u.name}</div>
                <div style={{ fontSize: 12, color: COLOR.textSecondary, marginTop: 2 }}>{u.dept} · {u.city} · {u.type}</div>
                <div style={{ fontSize: 11, fontFamily: "'IBM Plex Mono', monospace", color: COLOR.textMuted, marginTop: 4 }}>
                  {u.approxRank ? `~${Number(u.approxRank).toLocaleString("tr-TR")}. sıralama` : "sıralama verisi yok"} · {u.puanTuru}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => setOpenDetayId(detayAcik ? null : u.id)} style={{ ...ghostButtonStyle(), padding: "8px 12px", fontSize: 12 }}>
                  {detayAcik ? "Detayı Kapat" : "Detay"}
                </button>
                <button onClick={() => addToTercih(u)} disabled={added} style={{ ...buttonStyle(), padding: "8px 12px", fontSize: 12, opacity: added ? 0.4 : 1, cursor: added ? "default" : "pointer" }}>
                  {added ? "Eklendi" : "Listeye Ekle"}
                </button>
              </div>
            </div>
            {detayAcik && (
              <div style={{ borderTop: `1px solid ${COLOR.border}`, marginTop: 12 }}>
                <ProgramDetayKart kilavuzKodu={u.id} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function TercihListem({ tercihList, moveItem, removeItem }) {
  return (
    <div>
      <div style={{ ...cardStyle(), marginBottom: 14, fontSize: 12, color: COLOR.textSecondary, lineHeight: 1.6 }}>
        ÖSYM Aday İşlemleri ekranındaki tercih sırası mantığına benzer şekilde, üniversiteleri ekleyip sırasını değiştirebilirsin.
      </div>
      {tercihList.length === 0 && (
        <div style={{ ...cardStyle(), textAlign: "center", color: COLOR.textMuted, fontSize: 13 }}>
          Henüz tercih eklemedin. "Üniversiteler" sekmesinden ekleyebilirsin.
        </div>
      )}
      {tercihList.map((t, i) => (
        <div key={t.id} style={{ ...cardStyle(), marginBottom: 8, display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 18, fontWeight: 600, color: COLOR.textPrimary, minWidth: 24 }}>{i + 1}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: COLOR.textPrimary }}>{t.name}</div>
            <div style={{ fontSize: 11.5, color: COLOR.textSecondary }}>{t.dept} · {t.city}</div>
            <div style={{ fontSize: 10, fontFamily: "'IBM Plex Mono', monospace", color: COLOR.textMuted, marginTop: 2 }}>Tercih Kodu: {100000000 + i * 137 + t.id.length}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <button onClick={() => moveItem(i, -1)} disabled={i === 0} style={{ ...ghostButtonStyle(), padding: "3px 8px", fontSize: 11, opacity: i === 0 ? 0.3 : 1 }}>↑</button>
            <button onClick={() => moveItem(i, 1)} disabled={i === tercihList.length - 1} style={{ ...ghostButtonStyle(), padding: "3px 8px", fontSize: 11, opacity: i === tercihList.length - 1 ? 0.3 : 1 }}>↓</button>
          </div>
          <button onClick={() => removeItem(t.id)} style={{ ...ghostButtonStyle(), padding: "6px 10px", fontSize: 11 }}>Sil</button>
        </div>
      ))}
    </div>
  );
}

function Hesabim({ auth, onLogin, onLogout, saveStatus }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/auth/${mode === "login" ? "login" : "register"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Bir hata oluştu");
      onLogin({ token: data.access_token, email: data.email });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (auth) {
    return (
      <div style={cardStyle()}>
        <div style={{ fontSize: 14, fontWeight: 600, color: COLOR.textPrimary, marginBottom: 4 }}>{auth.email}</div>
        <div style={{ fontSize: 12, color: COLOR.textSecondary, marginBottom: 14, lineHeight: 1.6 }}>
          {saveStatus === "saving" && "Kaydediliyor…"}
          {saveStatus === "saved" && "Netlerin, tercih listen ve programın bu hesaba kaydedildi. Başka bir cihazda aynı hesapla giriş yapıp kaldığın yerden devam edebilirsin."}
          {saveStatus === "error" && "Kaydetme başarısız oldu. Backend'in (uvicorn) çalıştığından emin ol."}
          {saveStatus === "idle" && "Girdiğin netler, tercih listesi ve çalışma programı otomatik olarak bu hesaba kaydedilir."}
        </div>
        <button onClick={onLogout} style={{ ...ghostButtonStyle(), padding: "8px 14px", fontSize: 12 }}>Çıkış Yap</button>
      </div>
    );
  }

  return (
    <div style={cardStyle()}>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button onClick={() => setMode("login")}
          style={{ ...ghostButtonStyle(), flex: 1, padding: "8px 0", fontSize: 12, background: mode === "login" ? COLOR.cardRaised : "transparent" }}>
          Giriş Yap
        </button>
        <button onClick={() => setMode("register")}
          style={{ ...ghostButtonStyle(), flex: 1, padding: "8px 0", fontSize: 12, background: mode === "register" ? COLOR.cardRaised : "transparent" }}>
          Kayıt Ol
        </button>
      </div>
      <form onSubmit={submit}>
        <input type="email" required placeholder="E-posta" value={email} onChange={(e) => setEmail(e.target.value)}
          style={{ width: "100%", padding: "9px 10px", borderRadius: 10, border: `1.5px solid ${COLOR.borderStrong}`, background: COLOR.cardRaised, color: COLOR.textPrimary, fontSize: 13, marginBottom: 10, boxSizing: "border-box" }} />
        <input type="password" required minLength={6} placeholder="Şifre (en az 6 karakter)" value={password} onChange={(e) => setPassword(e.target.value)}
          style={{ width: "100%", padding: "9px 10px", borderRadius: 10, border: `1.5px solid ${COLOR.borderStrong}`, background: COLOR.cardRaised, color: COLOR.textPrimary, fontSize: 13, marginBottom: 10, boxSizing: "border-box" }} />
        {error && <div style={{ fontSize: 12, color: "#D9695C", marginBottom: 10 }}>{error}</div>}
        <button type="submit" disabled={loading} style={{ ...buttonStyle(), width: "100%", opacity: loading ? 0.5 : 1, cursor: loading ? "default" : "pointer" }}>
          {loading ? "…" : mode === "login" ? "Giriş Yap" : "Hesap Oluştur"}
        </button>
      </form>
      <div style={{ fontSize: 11.5, color: COLOR.textMuted, marginTop: 12, lineHeight: 1.5 }}>
        Giriş yaptığında netlerin, tercih listen ve çalışma programın bu hesaba kaydedilir; başka bir cihazdan aynı hesapla giriş yapınca kaldığın yerden devam edebilirsin.
      </div>
    </div>
  );
}

const MOTIVATION_SLOGANS = [
  "Bugün çözdüğün her soru, yarın seni bir adım öne taşır.",
  "Hedefin net, yolun senin elinde.",
  "Küçük ve düzenli adımlar, büyük sıralama farkları yaratır.",
  "Pes etmek yorar; denemeye devam etmek kazandırır.",
];

const HOME_FEATURES = [
  { tab: "koc", title: "Koç Programı", desc: "Netlerini gir, öncelikli konularını gör, sana özel bir çalışma programı çıkar.", cta: "Programı Başlat" },
  { tab: "hesaplama", title: "Net Hesaplama", desc: "Doğru/yanlış sayılarını gir, TYT ve AYT netlerini otomatik hesapla.", cta: "Net Hesapla" },
  { tab: "universiteler", title: "Üniversiteler", desc: "Binlerce üniversite ve bölümü canlı YÖK Atlas verisiyle ara, taban puanları karşılaştır.", cta: "Üniversite Ara" },
  { tab: "istatistikler", title: "İstatistikler", desc: "Bölümlerin yıllara göre taban puan ve başarı sırası trendini grafiklerle incele.", cta: "İstatistikleri Gör" },
  { tab: "tercih", title: "Tercih Listem", desc: "Beğendiğin bölümleri tercih listene ekle, sırasını değiştir.", cta: "Listemi Aç" },
  { tab: "sayac", title: "Sayaç", desc: "Sınava kalan süreyi gün gün takip et.", cta: "Sayacı Gör" },
];

function Slogan({ text, accent }) {
  return (
    <div style={{ textAlign: "center", padding: "56px 12px" }}>
      <div style={{ fontFamily: "'Sora', sans-serif", fontSize: 23, fontWeight: 700, lineHeight: 1.45, color: accent ? COLOR.accent : COLOR.textPrimary, maxWidth: 520, margin: "0 auto", letterSpacing: -0.2 }}>
        {text}
      </div>
    </div>
  );
}

function FeatureCard({ index, title, desc, cta, onGo }) {
  return (
    <div style={{ ...cardStyle(), display: "flex", gap: 18, alignItems: "flex-start", marginBottom: 14 }}>
      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12.5, fontWeight: 600, color: COLOR.accent, flexShrink: 0, width: 30, height: 30, borderRadius: "50%", border: `1.5px solid ${COLOR.accent}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        {String(index).padStart(2, "0")}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontFamily: "'Sora', sans-serif", fontSize: 17, fontWeight: 700, color: COLOR.textPrimary, marginBottom: 6 }}>{title}</div>
        <div style={{ fontSize: 13, color: COLOR.textSecondary, lineHeight: 1.6, marginBottom: 14 }}>{desc}</div>
        <button onClick={onGo} style={{ ...ghostButtonStyle(), padding: "8px 16px", fontSize: 12.5 }}>{cta} →</button>
      </div>
    </div>
  );
}

function AnaSayfa({ setSection }) {
  return (
    <div>
      <div style={{ textAlign: "center", padding: "36px 0 52px" }}>
        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, letterSpacing: 2, textTransform: "uppercase", color: COLOR.textMuted, marginBottom: 16 }}>YKS Koçu</div>
        <div style={{ fontFamily: "'Sora', sans-serif", fontSize: 38, fontWeight: 800, color: COLOR.textPrimary, lineHeight: 1.18, letterSpacing: -0.5, marginBottom: 18 }}>
          Doğru hedefi<br /><span style={{ color: COLOR.accent }}>sen belirlersin.</span>
        </div>
        <div style={{ fontSize: 14.5, color: COLOR.textSecondary, maxWidth: 440, margin: "0 auto 28px", lineHeight: 1.6 }}>
          Netlerini gir, sıralamanı tahmin et, doğru üniversiteyi ve bölümü bul. Hepsi tek yerde, ücretsiz.
        </div>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
          <button onClick={() => setSection("koc")} style={accentButtonStyle()}>Hemen Başla →</button>
          <button onClick={() => setSection("universiteler")} style={ghostButtonStyle()}>Üniversite Ara</button>
        </div>
      </div>

      <Slogan text={MOTIVATION_SLOGANS[0]} />

      <FeatureCard index={1} {...HOME_FEATURES[0]} onGo={() => setSection(HOME_FEATURES[0].tab)} />
      <FeatureCard index={2} {...HOME_FEATURES[1]} onGo={() => setSection(HOME_FEATURES[1].tab)} />

      <Slogan text={MOTIVATION_SLOGANS[1]} />

      <FeatureCard index={3} {...HOME_FEATURES[2]} onGo={() => setSection(HOME_FEATURES[2].tab)} />
      <FeatureCard index={4} {...HOME_FEATURES[3]} onGo={() => setSection(HOME_FEATURES[3].tab)} />

      <Slogan text={MOTIVATION_SLOGANS[2]} />

      <FeatureCard index={5} {...HOME_FEATURES[4]} onGo={() => setSection(HOME_FEATURES[4].tab)} />
      <FeatureCard index={6} {...HOME_FEATURES[5]} onGo={() => setSection(HOME_FEATURES[5].tab)} />

      <Slogan text={MOTIVATION_SLOGANS[3]} accent />

      <div style={{ textAlign: "center", padding: "4px 0 44px" }}>
        <button onClick={() => setSection("koc")} style={{ ...accentButtonStyle(), padding: "14px 30px", fontSize: 15 }}>Netlerini Gir, Başla →</button>
      </div>
    </div>
  );
}

export default function App() {
  const [section, setSection] = useState("anasayfa");
  const [step, setStep] = useState(1);
  const [maxReached, setMaxReached] = useState(1);
  const [track, setTrack] = useState("sayisal");
  const [tyt, setTyt] = useState({ turkce: "", sosyal1: "", matematik: "", fen: "" });
  const [ayt, setAyt] = useState({});
  const [showTargets, setShowTargets] = useState(false);
  const [tytTarget, setTytTarget] = useState({});
  const [aytTarget, setAytTarget] = useState({});
  const [dailyHours, setDailyHours] = useState(4);
  const [monthsLeft, setMonthsLeft] = useState("6-9");
  const [programGenerated, setProgramGenerated] = useState(false);
  const [tercihList, setTercihList] = useState([]);
  const [examDate, setExamDate] = useState("2027-06-19");

  const [theme, setTheme] = useState(() => {
    const stored = localStorage.getItem(THEME_STORAGE_KEY) || "dark";
    applyTheme(stored);
    return stored;
  });

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    localStorage.setItem(THEME_STORAGE_KEY, next);
    setTheme(next);
  }

  const [auth, setAuth] = useState(loadStoredAuth);
  const [stateLoaded, setStateLoaded] = useState(false);
  const [saveStatus, setSaveStatus] = useState("idle");

  function handleLogin(a) {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(a));
    setAuth(a);
    setSection("koc");
  }
  function handleLogout() {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setAuth(null);
    setStateLoaded(false);
    setSaveStatus("idle");
  }

  // Giriş yapınca (veya sayfa yenilenip token localStorage'dan yüklenince)
  // kayıtlı state'i backend'den çek ve ilgili state'lere dağıt.
  useEffect(() => {
    if (!auth) { setStateLoaded(true); return; }
    let cancelled = false;
    setStateLoaded(false);
    fetch(`${BACKEND_URL}/me/state`, { headers: { Authorization: `Bearer ${auth.token}` } })
      .then((res) => { if (!res.ok) throw new Error("state fetch failed"); return res.json(); })
      .then((data) => {
        if (cancelled || !data) return;
        if (data.track) setTrack(data.track);
        if (data.tyt) setTyt(data.tyt);
        if (data.ayt) setAyt(data.ayt);
        if (typeof data.showTargets === "boolean") setShowTargets(data.showTargets);
        if (data.tytTarget) setTytTarget(data.tytTarget);
        if (data.aytTarget) setAytTarget(data.aytTarget);
        if (data.dailyHours) setDailyHours(data.dailyHours);
        if (data.monthsLeft) setMonthsLeft(data.monthsLeft);
        if (data.tercihList) setTercihList(data.tercihList);
        if (data.examDate) setExamDate(data.examDate);
      })
      .catch(() => { if (!cancelled) setSaveStatus("error"); })
      .finally(() => { if (!cancelled) setStateLoaded(true); });
    return () => { cancelled = true; };
  }, [auth?.token]);

  // Giriş yapılmışken ilgili state parçaları değiştikçe backend'e debounce'lu kaydet.
  useEffect(() => {
    if (!auth || !stateLoaded) return;
    setSaveStatus("saving");
    const id = setTimeout(() => {
      fetch(`${BACKEND_URL}/me/state`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${auth.token}` },
        body: JSON.stringify({ track, tyt, ayt, showTargets, tytTarget, aytTarget, dailyHours, monthsLeft, tercihList, examDate }),
      })
        .then((res) => { if (!res.ok) throw new Error("state save failed"); setSaveStatus("saved"); })
        .catch(() => setSaveStatus("error"));
    }, 800);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth, stateLoaded, track, tyt, ayt, showTargets, tytTarget, aytTarget, dailyHours, monthsLeft, tercihList, examDate]);

  function addToTercih(u) {
    setTercihList((p) => (p.some((t) => t.id === u.id) ? p : [...p, u]));
  }
  function removeFromTercih(id) {
    setTercihList((p) => p.filter((t) => t.id !== id));
  }
  function moveTercih(index, dir) {
    setTercihList((p) => {
      const next = [...p];
      const j = index + dir;
      if (j < 0 || j >= next.length) return p;
      [next[index], next[j]] = [next[j], next[index]];
      return next;
    });
  }

  const aytSubjects = TRACKS[track].subjects;

  const allSubjects = useMemo(() => {
    const t = TYT_SUBJECTS.map((s) => ({ ...s, section: "TYT", net: tyt[s.key] === "" ? null : Number(tyt[s.key]), target: tytTarget[s.key] === "" || tytTarget[s.key] == null ? null : Number(tytTarget[s.key]) }));
    const a = aytSubjects.map((s) => ({ ...s, section: "AYT", net: ayt[s.key] === "" || ayt[s.key] == null ? null : Number(ayt[s.key]), target: aytTarget[s.key] === "" || aytTarget[s.key] == null ? null : Number(aytTarget[s.key]) }));
    return [...t, ...a];
  }, [tyt, ayt, tytTarget, aytTarget, aytSubjects]);

  const tytNet = TYT_SUBJECTS.reduce((sum, s) => sum + (Number(tyt[s.key]) || 0), 0);
  const tytTotal = TYT_SUBJECTS.reduce((sum, s) => sum + s.total, 0);
  const aytNet = aytSubjects.reduce((sum, s) => sum + (Number(ayt[s.key]) || 0), 0);
  const aytTotal = aytSubjects.reduce((sum, s) => sum + s.total, 0);

  const tytTargetNet = TYT_SUBJECTS.reduce((sum, s) => sum + (Number(tytTarget[s.key]) || 0), 0);
  const aytTargetNet = aytSubjects.reduce((sum, s) => sum + (Number(aytTarget[s.key]) || 0), 0);

  const tytRatio = tytTotal ? tytNet / tytTotal : 0;
  const aytRatio = aytTotal ? aytNet / aytTotal : 0;
  const combinedRatio = 0.4 * tytRatio + 0.6 * aytRatio;

  const targetCombinedRatio = 0.4 * (tytTotal ? tytTargetNet / tytTotal : 0) + 0.6 * (aytTotal ? aytTargetNet / aytTotal : 0);
  const hasTargets = showTargets && allSubjects.every((s) => s.target !== null);

  const pool = TRACKS[track].pool;
  function rankingFor(ratio) {
    const percentileFromTop = Math.pow(Math.max(0, 1 - ratio), 2.2) * 100;
    return Math.max(1, Math.round((percentileFromTop / 100) * pool));
  }
  const approxRanking = rankingFor(combinedRatio);
  const approxTargetRanking = rankingFor(targetCombinedRatio);

  const allFilled = allSubjects.every((s) => s.net !== null) && (!showTargets || allSubjects.every((s) => s.target !== null));

  const subjectsWithGap = allSubjects
    .filter((s) => s.net !== null && s.total > 0)
    .map((s) => {
      const gap = hasTargets ? Math.max(0.1, s.target - s.net) : Math.max(1, s.total * (1 - s.net / s.total));
      return { ...s, ratio: s.net / s.total, gap };
    })
    .sort((a, b) => b.gap - a.gap);

  const priority = subjectsWithGap.slice(0, Math.min(3, subjectsWithGap.length));
  const strong = subjectsWithGap.slice(Math.min(3, subjectsWithGap.length)).sort((a, b) => a.ratio - b.ratio);

  const totalGap = subjectsWithGap.reduce((sum, s) => sum + s.gap, 0) || 1;
  const totalDays = MONTHS_TO_DAYS[monthsLeft];
  const priorityKeys = new Set(priority.map((s) => s.key));

  const plan = subjectsWithGap.map((s) => {
    const weight = s.gap / totalGap;
    const daysAllocated = Math.max(2, Math.round(totalDays * weight));
    const remainingCount = Math.max(1, Math.round(s.topics.length * Math.min(1, s.gap / s.total)));
    const remainingTopics = s.topics.slice(0, remainingCount);
    return { ...s, daysAllocated, remainingTopics };
  }).sort((a, b) => b.daysAllocated - a.daysAllocated);

  function goNext() {
    const n = Math.min(4, step + 1);
    setStep(n);
    setMaxReached((m) => Math.max(m, n));
  }

  function handleImportFromCalc(newTyt, newAyt) {
    setTyt((p) => ({ ...p, ...newTyt }));
    setAyt((p) => ({ ...p, ...newAyt }));
    setStep(1);
    setMaxReached(1);
  }

  return (
    <div style={{ background: COLOR.bg, minHeight: "100vh", fontFamily: "'Inter', sans-serif", transition: "background 0.2s ease" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Sora:wght@500;600;700;800&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap');
        html, body, #root { margin: 0; padding: 0; min-height: 100%; background: ${COLOR.bg}; }
        select { color-scheme: ${theme}; }
        input::placeholder { color: ${COLOR.textMuted}; }`}</style>

      <div style={{ borderBottom: `1px solid ${COLOR.border}` }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "18px 32px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, letterSpacing: 2, color: COLOR.textMuted, textTransform: "uppercase", marginBottom: 4 }}>YKS Koçu — Prototip</div>
            <div style={{ fontFamily: "'Sora', sans-serif", fontSize: 22, fontWeight: 700, color: COLOR.textPrimary, letterSpacing: -0.3 }}>Netlerini gir, yol haritanı gör</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
            <NavBar section={section} setSection={setSection} />
            <button onClick={toggleTheme} aria-label="Temayı değiştir" title="Temayı değiştir"
              style={{ flexShrink: 0, width: 38, height: 38, borderRadius: "50%", border: `1.5px solid ${COLOR.borderStrong}`, background: COLOR.card, color: COLOR.textPrimary, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
              <ThemeToggleIcon theme={theme} />
            </button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 640, margin: "0 auto", padding: "32px 24px" }}>
        {section === "anasayfa" && <AnaSayfa setSection={setSection} />}
        {section === "hesaplama" && <NetHesaplama track={track} onImport={handleImportFromCalc} setSection={setSection} />}
        {section === "ipuclari" && <HizliIpuclari />}
        {section === "konudagilimi" && <KonuDagilimi />}
        {section === "universiteler" && <Universiteler tercihList={tercihList} addToTercih={addToTercih} />}
        {section === "istatistikler" && <Istatistikler />}
        {section === "tercih" && <TercihListem tercihList={tercihList} moveItem={moveTercih} removeItem={removeFromTercih} />}
        {section === "sayac" && <Sayac examDate={examDate} setExamDate={setExamDate} />}
        {section === "hesabim" && <Hesabim auth={auth} onLogin={handleLogin} onLogout={handleLogout} saveStatus={saveStatus} />}

        {section === "koc" && (
          <div>
            <StepDots step={step} setStep={setStep} maxReached={maxReached} />

            {step === 1 && (
              <div style={cardStyle()}>
                <div style={{ marginBottom: 14 }}>
                  <label style={{ fontSize: 13, color: COLOR.textSecondary, fontWeight: 500 }}>AYT alanın</label>
                  <select value={track} onChange={(e) => { setTrack(e.target.value); setAyt({}); setAytTarget({}); }}
                    style={{ display: "block", marginTop: 6, width: "100%", padding: "9px 10px", borderRadius: 10, border: `1.5px solid ${COLOR.borderStrong}`, background: COLOR.cardRaised, fontSize: 14, color: COLOR.textPrimary }}>
                    {Object.entries(TRACKS).map(([key, t]) => <option key={key} value={key}>{t.label}</option>)}
                  </select>
                </div>

                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: COLOR.textSecondary, marginBottom: 6, cursor: "pointer" }}>
                  <input type="checkbox" checked={showTargets} onChange={(e) => setShowTargets(e.target.checked)} />
                  Hedef net de girmek istiyorum
                </label>

                <div style={{ fontSize: 13, fontWeight: 600, color: COLOR.textPrimary, marginTop: 16, marginBottom: 4 }}>TYT</div>
                {TYT_SUBJECTS.map((s) => (
                  <NetInputRow key={s.key} label={s.label} total={s.total} value={tyt[s.key]} onChange={(v) => setTyt((p) => ({ ...p, [s.key]: v }))}
                    targetValue={tytTarget[s.key] ?? ""} onTargetChange={(v) => setTytTarget((p) => ({ ...p, [s.key]: v }))} showTarget={showTargets} />
                ))}

                <div style={{ fontSize: 13, fontWeight: 600, color: COLOR.textPrimary, marginTop: 16, marginBottom: 4 }}>AYT — {TRACKS[track].label}</div>
                {aytSubjects.map((s) => (
                  <NetInputRow key={s.key} label={s.label} total={s.total} value={ayt[s.key] ?? ""} onChange={(v) => setAyt((p) => ({ ...p, [s.key]: v }))}
                    targetValue={aytTarget[s.key] ?? ""} onTargetChange={(v) => setAytTarget((p) => ({ ...p, [s.key]: v }))} showTarget={showTargets} />
                ))}

                <button disabled={!allFilled} onClick={goNext} style={{ ...buttonStyle(), marginTop: 20, width: "100%", opacity: allFilled ? 1 : 0.35, cursor: allFilled ? "pointer" : "default" }}>
                  Sıralama tahminini gör
                </button>
              </div>
            )}

            {step === 2 && (
              <div>
                <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
                  <div style={{ ...cardStyle(), flex: 1, textAlign: "center" }}>
                    <div style={{ fontSize: 11, color: COLOR.textSecondary }}>Mevcut sıralama</div>
                    <div style={{ fontFamily: "'Sora', sans-serif", fontSize: 28, fontWeight: 600, color: COLOR.textPrimary, margin: "4px 0" }}>~{approxRanking.toLocaleString("tr-TR")}</div>
                  </div>
                  {hasTargets && (
                    <div style={{ ...cardStyle(), flex: 1, textAlign: "center", border: `1px solid ${COLOR.textPrimary}` }}>
                      <div style={{ fontSize: 11, color: COLOR.textSecondary }}>Hedef sıralama</div>
                      <div style={{ fontFamily: "'Sora', sans-serif", fontSize: 28, fontWeight: 600, color: COLOR.textPrimary, margin: "4px 0" }}>~{approxTargetRanking.toLocaleString("tr-TR")}</div>
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
                  <div style={{ ...cardStyle(), flex: 1, textAlign: "center" }}>
                    <div style={{ fontSize: 11, color: COLOR.textSecondary }}>TYT net</div>
                    <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 20, fontWeight: 600, color: COLOR.textPrimary }}>{tytNet.toFixed(2)}</div>
                    <div style={{ fontSize: 11, color: COLOR.textMuted }}>/ {tytTotal}</div>
                  </div>
                  <div style={{ ...cardStyle(), flex: 1, textAlign: "center" }}>
                    <div style={{ fontSize: 11, color: COLOR.textSecondary }}>AYT net</div>
                    <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 20, fontWeight: 600, color: COLOR.textPrimary }}>{aytNet.toFixed(2)}</div>
                    <div style={{ fontSize: 11, color: COLOR.textMuted }}>/ {aytTotal}</div>
                  </div>
                </div>

                <div style={{ ...cardStyle(), fontSize: 12.5, color: COLOR.textSecondary, lineHeight: 1.6, marginBottom: 16 }}>
                  Bu sayılar gerçek OSYM verisiyle değil, basit bir yaklaşık formülle hesaplandı (OBP, diploma notu ve yıllık soru zorluğu dahil değil). Yön göstermesi için kaba bir tahmin.
                </div>

                <div style={{ display: "flex", gap: 10 }}>
                  <button onClick={() => setStep(1)} style={ghostButtonStyle()}>Geri</button>
                  <button onClick={goNext} style={{ ...buttonStyle(), flex: 1 }}>Öncelikli konulara bak</button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <div style={{ ...cardStyle(), marginBottom: 12 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: COLOR.textPrimary, marginBottom: 10 }}>Önce bunlara odaklan</div>
                  {priority.map((s) => (
                    <div key={s.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 10px", background: COLOR.textPrimary, borderRadius: 8, marginBottom: 6 }}>
                      <span style={{ fontSize: 13.5, color: COLOR.bg, fontWeight: 500 }}>{s.label}</span>
                      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: COLOR.bg, fontWeight: 600 }}>{hasTargets ? `+${s.gap.toFixed(1)} net gerek` : `%${Math.round(s.ratio * 100)}`}</span>
                    </div>
                  ))}
                </div>
                <div style={cardStyle()}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: COLOR.textSecondary, marginBottom: 10 }}>İyi durumdasın</div>
                  {strong.length === 0 && <div style={{ fontSize: 12.5, color: COLOR.textMuted }}>Henüz güçlü bir ders yok, önce zayıfları toparlayalım.</div>}
                  {strong.map((s) => (
                    <div key={s.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 10px", border: `1px solid ${COLOR.borderStrong}`, borderRadius: 8, marginBottom: 6 }}>
                      <span style={{ fontSize: 13.5, color: COLOR.textPrimary, fontWeight: 500 }}>{s.label}</span>
                      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: COLOR.textSecondary, fontWeight: 600 }}>%{Math.round(s.ratio * 100)}</span>
                    </div>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
                  <button onClick={() => setStep(2)} style={ghostButtonStyle()}>Geri</button>
                  <button onClick={goNext} style={{ ...buttonStyle(), flex: 1 }}>Çalışma programını oluştur</button>
                </div>
              </div>
            )}

            {step === 4 && (
              <div>
                <div style={{ ...cardStyle(), marginBottom: 14 }}>
                  <label style={{ fontSize: 13, color: COLOR.textSecondary, fontWeight: 500 }}>Günde kaç saat çalışabilirsin?</label>
                  <input type="number" min="1" max="14" value={dailyHours} onChange={(e) => setDailyHours(Math.max(1, Math.min(14, Number(e.target.value) || 1)))}
                    style={{ display: "block", marginTop: 6, width: 100, padding: "8px 10px", borderRadius: 10, border: `1.5px solid ${COLOR.borderStrong}`, background: COLOR.cardRaised, color: COLOR.textPrimary, fontFamily: "'IBM Plex Mono', monospace", fontSize: 15 }} />

                  <label style={{ fontSize: 13, color: COLOR.textSecondary, fontWeight: 500, marginTop: 14, display: "block" }}>Sınava ne kadar kaldı?</label>
                  <select value={monthsLeft} onChange={(e) => { setMonthsLeft(e.target.value); setProgramGenerated(false); }}
                    style={{ display: "block", marginTop: 6, width: "100%", padding: "9px 10px", borderRadius: 10, border: `1.5px solid ${COLOR.borderStrong}`, background: COLOR.cardRaised, color: COLOR.textPrimary, fontSize: 14 }}>
                    <option value="<3">3 aydan az</option>
                    <option value="3-6">3-6 ay</option>
                    <option value="6-9">6-9 ay</option>
                    <option value="9+">9 aydan fazla</option>
                  </select>

                  <button onClick={() => setProgramGenerated(true)} style={{ ...buttonStyle(), marginTop: 16, width: "100%" }}>Program oluştur</button>
                </div>

                {programGenerated && (
                  <div style={cardStyle()}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: COLOR.textPrimary, marginBottom: 12 }}>Konu bitirme planı</div>
                    {plan.map((s) => (
                      <div key={s.key} style={{ padding: "12px 0", borderBottom: `1px solid ${COLOR.border}` }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                          <span style={{ fontSize: 14, fontWeight: 500, color: COLOR.textPrimary }}>
                            {s.label}
                            {priorityKeys.has(s.key) && <span style={{ marginLeft: 8, fontSize: 10, fontFamily: "'IBM Plex Mono', monospace", color: COLOR.bg, background: COLOR.textPrimary, borderRadius: 4, padding: "2px 6px" }}>ÖNCELİK</span>}
                          </span>
                          <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, fontWeight: 600, color: COLOR.textPrimary }}>{s.daysAllocated} günde bitir</span>
                        </div>
                        <div style={{ fontSize: 12, color: COLOR.textSecondary, marginTop: 6, lineHeight: 1.6 }}>Konular: {s.remainingTopics.join(", ")}</div>
                      </div>
                    ))}
                    <div style={{ fontSize: 11.5, color: COLOR.textMuted, marginTop: 12, lineHeight: 1.6 }}>
                      Gün sayıları, sınava kalan süreye{hasTargets ? " ve hedef-mevcut net farkına" : " ve net oranına"} göre kabaca dağıtıldı; gerçek müfredat başlıklarına göre kalibre edilebilir.
                    </div>
                  </div>
                )}

                <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
                  <button onClick={() => setStep(3)} style={ghostButtonStyle()}>Geri</button>
                  <button onClick={() => { setStep(1); setProgramGenerated(false); }} style={{ ...buttonStyle(), flex: 1 }}>Netleri güncelle</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}