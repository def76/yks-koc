import { useState, useEffect, useMemo } from "react";

const COLOR = {
  bg: "#0A0A0A",
  card: "#141414",
  cardRaised: "#1C1C1C",
  border: "#2A2A2A",
  borderStrong: "#3D3D3D",
  grid: "#161616",
  textPrimary: "#F2F2F0",
  textSecondary: "#9C9C99",
  textMuted: "#5E5E5B",
};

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
          fontFamily: mono ? "'IBM Plex Mono', monospace" : "'IBM Plex Sans', sans-serif",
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
        <div style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 14, fontWeight: 500, color: COLOR.textPrimary }}>{label}</div>
        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: COLOR.textMuted }}>{total} soru</div>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <div>
          {showTarget && <div style={{ fontSize: 9, color: COLOR.textMuted, textAlign: "center", marginBottom: 2 }}>MEVCUT</div>}
          <input
            type="number" min="0" max={total} step="0.25" value={value} placeholder="0"
            onChange={(e) => onChange(clampNet(e.target.value, total))}
            style={{ width: 64, textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", fontSize: 14, fontWeight: 500, color: COLOR.textPrimary, background: COLOR.cardRaised, border: `1.5px solid ${COLOR.borderStrong}`, borderRadius: 6, padding: "6px 8px", outline: "none" }}
          />
        </div>
        {showTarget && (
          <div>
            <div style={{ fontSize: 9, color: COLOR.textMuted, textAlign: "center", marginBottom: 2 }}>HEDEF</div>
            <input
              type="number" min="0" max={total} step="0.25" value={targetValue} placeholder="0"
              onChange={(e) => onTargetChange(clampNet(e.target.value, total))}
              style={{ width: 64, textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", fontSize: 14, fontWeight: 500, color: COLOR.bg, background: COLOR.textPrimary, border: `1.5px solid ${COLOR.textPrimary}`, borderRadius: 6, padding: "6px 8px", outline: "none" }}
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
            <span style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 11, color: active ? COLOR.textPrimary : COLOR.textSecondary, fontWeight: active ? 500 : 400 }}>{l}</span>
          </button>
        );
      })}
    </div>
  );
}

const cardStyle = { background: COLOR.card, border: `1px solid ${COLOR.border}`, borderRadius: 10, padding: "18px 20px" };
const buttonStyle = { fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 14, fontWeight: 500, color: COLOR.bg, background: COLOR.textPrimary, border: "none", borderRadius: 8, padding: "11px 20px", cursor: "pointer" };
const ghostButtonStyle = { ...buttonStyle, background: "transparent", color: COLOR.textPrimary, border: `1.5px solid ${COLOR.borderStrong}` };

function NavBar({ section, setSection }) {
  const items = [
    { key: "koc", label: "Koç Programı" },
    { key: "hesaplama", label: "Net Hesaplama" },
    { key: "ipuclari", label: "Hızlı İpuçları" },
    { key: "universiteler", label: "Üniversiteler" },
    { key: "tercih", label: "Tercih Listem" },
    { key: "sayac", label: "Sayaç" },
  ];
  return (
    <div style={{ display: "flex", gap: 8, marginBottom: 22, flexWrap: "wrap" }}>
      {items.map((it) => {
        const active = section === it.key;
        return (
          <button key={it.key} onClick={() => setSection(it.key)}
            style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 12.5, fontWeight: 500, padding: "8px 14px", borderRadius: 20, cursor: "pointer",
              background: active ? COLOR.textPrimary : "transparent", color: active ? COLOR.bg : COLOR.textSecondary, border: `1.5px solid ${active ? COLOR.textPrimary : COLOR.borderStrong}` }}>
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
      <div style={{ ...cardStyle, marginBottom: 14 }}>
        <label style={{ fontSize: 12, color: COLOR.textSecondary, fontWeight: 500 }}>Karşılaştırma yılı</label>
        <select value={year} onChange={(e) => setYear(e.target.value)}
          style={{ display: "block", marginTop: 6, marginBottom: 12, width: "100%", padding: "9px 10px", borderRadius: 8, border: `1.5px solid ${COLOR.borderStrong}`, background: COLOR.cardRaised, color: COLOR.textPrimary, fontSize: 14 }}>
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

      <div style={{ ...cardStyle, textAlign: "center", marginBottom: 14 }}>
        <div style={{ fontSize: 12, color: COLOR.textSecondary }}>Toplam net</div>
        <div style={{ fontFamily: "'Fraunces', serif", fontSize: 32, fontWeight: 600, color: COLOR.textPrimary }}>{totalNet.toFixed(2)}</div>
        <div style={{ fontSize: 12, color: COLOR.textSecondary, marginTop: 8 }}>Tahmini sıralama ({year})</div>
        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 18, fontWeight: 600, color: COLOR.textPrimary }}>~{approxRank.toLocaleString("tr-TR")}</div>
      </div>

      <div style={{ display: "flex", gap: 10, marginBottom: 10 }}>
        <button onClick={downloadImage} style={{ ...ghostButtonStyle, flex: 1 }}>Sonucu Görsel Olarak İndir</button>
        <button onClick={handleImport} style={{ ...buttonStyle, flex: 1 }}>Koç Programı'na Aktar</button>
      </div>
    </div>
  );
}

function HizliIpuclari() {
  return (
    <div>
      <div style={{ ...cardStyle, marginBottom: 14 }}>
        <div style={{ fontSize: 12.5, color: COLOR.textSecondary, lineHeight: 1.6 }}>
          Az konuyla çok soru getiren, kısa sürede net yükselten başlıklar. Sınav yaklaştıysa önce buradan çalış.
        </div>
      </div>
      {Object.entries(QUICK_TIPS).map(([section, subjects]) => (
        <div key={section} style={{ marginBottom: 14 }}>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, letterSpacing: 1.5, color: COLOR.textMuted, textTransform: "uppercase", marginBottom: 8 }}>{section}</div>
          {subjects.map((s) => (
            <div key={s.subject} style={{ ...cardStyle, marginBottom: 10 }}>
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
      <div style={{ ...cardStyle, textAlign: "center", marginBottom: 16 }}>
        <div style={{ fontSize: 12, color: COLOR.textSecondary, marginBottom: 10 }}>Sınava kalan süre</div>
        <div style={{ display: "flex", justifyContent: "center", gap: 14 }}>
          {[["gün", gun], ["saat", saat], ["dakika", dakika], ["saniye", saniye]].map(([label, val]) => (
            <div key={label}>
              <div style={{ fontFamily: "'Fraunces', serif", fontSize: 30, fontWeight: 600, color: COLOR.textPrimary }}>{String(val).padStart(2, "0")}</div>
              <div style={{ fontSize: 10, color: COLOR.textMuted, textTransform: "uppercase", letterSpacing: 1 }}>{label}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ ...cardStyle, marginBottom: 16 }}>
        <label style={{ fontSize: 12, color: COLOR.textSecondary, fontWeight: 500 }}>Sınav tarihini ayarla</label>
        <input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)}
          style={{ display: "block", marginTop: 6, width: "100%", padding: "9px 10px", borderRadius: 8, border: `1.5px solid ${COLOR.borderStrong}`, background: COLOR.cardRaised, color: COLOR.textPrimary, fontFamily: "'IBM Plex Mono', monospace", fontSize: 14 }} />
        <div style={{ fontSize: 11, color: COLOR.textMuted, marginTop: 8, lineHeight: 1.5 }}>Kesin oturum tarihleri ÖSYM tarafından açıklandığında burayı güncelle; şimdilik tahmini bir tarih girildi.</div>
      </div>

      <div style={cardStyle}>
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

function Universiteler({ tercihList, addToTercih }) {
  const [query, setQuery] = useState("");
  const [puanFilter, setPuanFilter] = useState("Hepsi");
  const [liveResults, setLiveResults] = useState(null);
  const [status, setStatus] = useState("idle");

  useEffect(() => {
    if (query.trim().length < 2) {
      setLiveResults(null);
      setStatus("idle");
      return;
    }
    setStatus("loading");
    const id = setTimeout(() => {
      fetch(`${BACKEND_URL}/universite-ara?q=${encodeURIComponent(query)}&limit=30`)
        .then((res) => { if (!res.ok) throw new Error("backend error"); return res.json(); })
        .then((data) => { setLiveResults((data.results || []).map(normalizeApiResult)); setStatus("live"); })
        .catch(() => { setLiveResults(null); setStatus("offline"); });
    }, 400);
    return () => clearTimeout(id);
  }, [query]);

  const baseList = liveResults || SAMPLE_UNIVERSITIES;
  const filtered = baseList
    .filter((u) => puanFilter === "Hepsi" || u.puanTuru === puanFilter)
    .filter((u) => liveResults || (u.name + u.dept + u.city).toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => (a.approxRank || 999999) - (b.approxRank || 999999));

  return (
    <div>
      <div style={{ ...cardStyle, marginBottom: 14, fontSize: 12, color: COLOR.textSecondary, lineHeight: 1.6 }}>
        {status === "live" && <span>Canlı YÖK Atlas verisi gösteriliyor.</span>}
        {status === "loading" && <span>Aranıyor…</span>}
        {(status === "idle" || status === "offline") && (
          <span>
            {status === "offline" ? "Backend'e ulaşılamadı, " : ""}
            Örnek/temsili veri gösteriliyor. Yerel backend'in ({BACKEND_URL}) çalıştığından emin olup en az 2 harf yazarak canlı arama yapabilirsin.
          </span>
        )}
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        <input placeholder="Üniversite, bölüm veya şehir ara" value={query} onChange={(e) => setQuery(e.target.value)}
          style={{ flex: 1, padding: "9px 10px", borderRadius: 8, border: `1.5px solid ${COLOR.borderStrong}`, background: COLOR.cardRaised, color: COLOR.textPrimary, fontSize: 13 }} />
        <select value={puanFilter} onChange={(e) => setPuanFilter(e.target.value)}
          style={{ padding: "9px 10px", borderRadius: 8, border: `1.5px solid ${COLOR.borderStrong}`, background: COLOR.cardRaised, color: COLOR.textPrimary, fontSize: 13 }}>
          {["Hepsi", "Sayısal", "Eşit Ağırlık", "Sözel", "Dil"].map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      {filtered.map((u) => {
        const added = tercihList.some((t) => t.id === u.id);
        return (
          <div key={u.id} style={{ ...cardStyle, marginBottom: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: COLOR.textPrimary }}>{u.name}</div>
              <div style={{ fontSize: 12, color: COLOR.textSecondary, marginTop: 2 }}>{u.dept} · {u.city} · {u.type}</div>
              <div style={{ fontSize: 11, fontFamily: "'IBM Plex Mono', monospace", color: COLOR.textMuted, marginTop: 4 }}>
                {u.approxRank ? `~${Number(u.approxRank).toLocaleString("tr-TR")}. sıralama` : "sıralama verisi yok"} · {u.puanTuru}
              </div>
            </div>
            <button onClick={() => addToTercih(u)} disabled={added} style={{ ...buttonStyle, padding: "8px 12px", fontSize: 12, opacity: added ? 0.4 : 1, cursor: added ? "default" : "pointer" }}>
              {added ? "Eklendi" : "Listeye Ekle"}
            </button>
          </div>
        );
      })}
    </div>
  );
}

function TercihListem({ tercihList, moveItem, removeItem }) {
  return (
    <div>
      <div style={{ ...cardStyle, marginBottom: 14, fontSize: 12, color: COLOR.textSecondary, lineHeight: 1.6 }}>
        ÖSYM Aday İşlemleri ekranındaki tercih sırası mantığına benzer şekilde, üniversiteleri ekleyip sırasını değiştirebilirsin.
      </div>
      {tercihList.length === 0 && (
        <div style={{ ...cardStyle, textAlign: "center", color: COLOR.textMuted, fontSize: 13 }}>
          Henüz tercih eklemedin. "Üniversiteler" sekmesinden ekleyebilirsin.
        </div>
      )}
      {tercihList.map((t, i) => (
        <div key={t.id} style={{ ...cardStyle, marginBottom: 8, display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 18, fontWeight: 600, color: COLOR.textPrimary, minWidth: 24 }}>{i + 1}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: COLOR.textPrimary }}>{t.name}</div>
            <div style={{ fontSize: 11.5, color: COLOR.textSecondary }}>{t.dept} · {t.city}</div>
            <div style={{ fontSize: 10, fontFamily: "'IBM Plex Mono', monospace", color: COLOR.textMuted, marginTop: 2 }}>Tercih Kodu: {100000000 + i * 137 + t.id.length}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <button onClick={() => moveItem(i, -1)} disabled={i === 0} style={{ ...ghostButtonStyle, padding: "3px 8px", fontSize: 11, opacity: i === 0 ? 0.3 : 1 }}>↑</button>
            <button onClick={() => moveItem(i, 1)} disabled={i === tercihList.length - 1} style={{ ...ghostButtonStyle, padding: "3px 8px", fontSize: 11, opacity: i === tercihList.length - 1 ? 0.3 : 1 }}>↓</button>
          </div>
          <button onClick={() => removeItem(t.id)} style={{ ...ghostButtonStyle, padding: "6px 10px", fontSize: 11 }}>Sil</button>
        </div>
      ))}
    </div>
  );
}

export default function App() {
  const [section, setSection] = useState("koc");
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
    <div style={{ background: COLOR.bg, backgroundImage: `linear-gradient(${COLOR.grid} 1px, transparent 1px), linear-gradient(90deg, ${COLOR.grid} 1px, transparent 1px)`, backgroundSize: "22px 22px", minHeight: 600, padding: "32px 24px", fontFamily: "'IBM Plex Sans', sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap');
        select { color-scheme: dark; }`}</style>

      <div style={{ maxWidth: 560, margin: "0 auto" }}>
        <div style={{ marginBottom: 22 }}>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, letterSpacing: 2, color: COLOR.textMuted, textTransform: "uppercase", marginBottom: 4 }}>YKS Koçu — Prototip</div>
          <div style={{ fontFamily: "'Fraunces', serif", fontSize: 26, fontWeight: 600, color: COLOR.textPrimary }}>Netlerini gir, yol haritanı gör</div>
        </div>

        <NavBar section={section} setSection={setSection} />

        {section === "hesaplama" && <NetHesaplama track={track} onImport={handleImportFromCalc} setSection={setSection} />}
        {section === "ipuclari" && <HizliIpuclari />}
        {section === "universiteler" && <Universiteler tercihList={tercihList} addToTercih={addToTercih} />}
        {section === "tercih" && <TercihListem tercihList={tercihList} moveItem={moveTercih} removeItem={removeFromTercih} />}
        {section === "sayac" && <Sayac examDate={examDate} setExamDate={setExamDate} />}

        {section === "koc" && (
          <div>
            <StepDots step={step} setStep={setStep} maxReached={maxReached} />

            {step === 1 && (
              <div style={cardStyle}>
                <div style={{ marginBottom: 14 }}>
                  <label style={{ fontSize: 13, color: COLOR.textSecondary, fontWeight: 500 }}>AYT alanın</label>
                  <select value={track} onChange={(e) => { setTrack(e.target.value); setAyt({}); setAytTarget({}); }}
                    style={{ display: "block", marginTop: 6, width: "100%", padding: "9px 10px", borderRadius: 8, border: `1.5px solid ${COLOR.borderStrong}`, background: COLOR.cardRaised, fontSize: 14, color: COLOR.textPrimary }}>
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

                <button disabled={!allFilled} onClick={goNext} style={{ ...buttonStyle, marginTop: 20, width: "100%", opacity: allFilled ? 1 : 0.35, cursor: allFilled ? "pointer" : "default" }}>
                  Sıralama tahminini gör
                </button>
              </div>
            )}

            {step === 2 && (
              <div>
                <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
                  <div style={{ ...cardStyle, flex: 1, textAlign: "center" }}>
                    <div style={{ fontSize: 11, color: COLOR.textSecondary }}>Mevcut sıralama</div>
                    <div style={{ fontFamily: "'Fraunces', serif", fontSize: 28, fontWeight: 600, color: COLOR.textPrimary, margin: "4px 0" }}>~{approxRanking.toLocaleString("tr-TR")}</div>
                  </div>
                  {hasTargets && (
                    <div style={{ ...cardStyle, flex: 1, textAlign: "center", border: `1px solid ${COLOR.textPrimary}` }}>
                      <div style={{ fontSize: 11, color: COLOR.textSecondary }}>Hedef sıralama</div>
                      <div style={{ fontFamily: "'Fraunces', serif", fontSize: 28, fontWeight: 600, color: COLOR.textPrimary, margin: "4px 0" }}>~{approxTargetRanking.toLocaleString("tr-TR")}</div>
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
                  <div style={{ ...cardStyle, flex: 1, textAlign: "center" }}>
                    <div style={{ fontSize: 11, color: COLOR.textSecondary }}>TYT net</div>
                    <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 20, fontWeight: 600, color: COLOR.textPrimary }}>{tytNet.toFixed(2)}</div>
                    <div style={{ fontSize: 11, color: COLOR.textMuted }}>/ {tytTotal}</div>
                  </div>
                  <div style={{ ...cardStyle, flex: 1, textAlign: "center" }}>
                    <div style={{ fontSize: 11, color: COLOR.textSecondary }}>AYT net</div>
                    <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 20, fontWeight: 600, color: COLOR.textPrimary }}>{aytNet.toFixed(2)}</div>
                    <div style={{ fontSize: 11, color: COLOR.textMuted }}>/ {aytTotal}</div>
                  </div>
                </div>

                <div style={{ ...cardStyle, fontSize: 12.5, color: COLOR.textSecondary, lineHeight: 1.6, marginBottom: 16 }}>
                  Bu sayılar gerçek OSYM verisiyle değil, basit bir yaklaşık formülle hesaplandı (OBP, diploma notu ve yıllık soru zorluğu dahil değil). Yön göstermesi için kaba bir tahmin.
                </div>

                <div style={{ display: "flex", gap: 10 }}>
                  <button onClick={() => setStep(1)} style={ghostButtonStyle}>Geri</button>
                  <button onClick={goNext} style={{ ...buttonStyle, flex: 1 }}>Öncelikli konulara bak</button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <div style={{ ...cardStyle, marginBottom: 12 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: COLOR.textPrimary, marginBottom: 10 }}>Önce bunlara odaklan</div>
                  {priority.map((s) => (
                    <div key={s.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 10px", background: COLOR.textPrimary, borderRadius: 6, marginBottom: 6 }}>
                      <span style={{ fontSize: 13.5, color: COLOR.bg, fontWeight: 500 }}>{s.label}</span>
                      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: COLOR.bg, fontWeight: 600 }}>{hasTargets ? `+${s.gap.toFixed(1)} net gerek` : `%${Math.round(s.ratio * 100)}`}</span>
                    </div>
                  ))}
                </div>
                <div style={cardStyle}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: COLOR.textSecondary, marginBottom: 10 }}>İyi durumdasın</div>
                  {strong.length === 0 && <div style={{ fontSize: 12.5, color: COLOR.textMuted }}>Henüz güçlü bir ders yok, önce zayıfları toparlayalım.</div>}
                  {strong.map((s) => (
                    <div key={s.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 10px", border: `1px solid ${COLOR.borderStrong}`, borderRadius: 6, marginBottom: 6 }}>
                      <span style={{ fontSize: 13.5, color: COLOR.textPrimary, fontWeight: 500 }}>{s.label}</span>
                      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: COLOR.textSecondary, fontWeight: 600 }}>%{Math.round(s.ratio * 100)}</span>
                    </div>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
                  <button onClick={() => setStep(2)} style={ghostButtonStyle}>Geri</button>
                  <button onClick={goNext} style={{ ...buttonStyle, flex: 1 }}>Çalışma programını oluştur</button>
                </div>
              </div>
            )}

            {step === 4 && (
              <div>
                <div style={{ ...cardStyle, marginBottom: 14 }}>
                  <label style={{ fontSize: 13, color: COLOR.textSecondary, fontWeight: 500 }}>Günde kaç saat çalışabilirsin?</label>
                  <input type="number" min="1" max="14" value={dailyHours} onChange={(e) => setDailyHours(Math.max(1, Math.min(14, Number(e.target.value) || 1)))}
                    style={{ display: "block", marginTop: 6, width: 100, padding: "8px 10px", borderRadius: 8, border: `1.5px solid ${COLOR.borderStrong}`, background: COLOR.cardRaised, color: COLOR.textPrimary, fontFamily: "'IBM Plex Mono', monospace", fontSize: 15 }} />

                  <label style={{ fontSize: 13, color: COLOR.textSecondary, fontWeight: 500, marginTop: 14, display: "block" }}>Sınava ne kadar kaldı?</label>
                  <select value={monthsLeft} onChange={(e) => { setMonthsLeft(e.target.value); setProgramGenerated(false); }}
                    style={{ display: "block", marginTop: 6, width: "100%", padding: "9px 10px", borderRadius: 8, border: `1.5px solid ${COLOR.borderStrong}`, background: COLOR.cardRaised, color: COLOR.textPrimary, fontSize: 14 }}>
                    <option value="<3">3 aydan az</option>
                    <option value="3-6">3-6 ay</option>
                    <option value="6-9">6-9 ay</option>
                    <option value="9+">9 aydan fazla</option>
                  </select>

                  <button onClick={() => setProgramGenerated(true)} style={{ ...buttonStyle, marginTop: 16, width: "100%" }}>Program oluştur</button>
                </div>

                {programGenerated && (
                  <div style={cardStyle}>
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
                  <button onClick={() => setStep(3)} style={ghostButtonStyle}>Geri</button>
                  <button onClick={() => { setStep(1); setProgramGenerated(false); }} style={{ ...buttonStyle, flex: 1 }}>Netleri güncelle</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}