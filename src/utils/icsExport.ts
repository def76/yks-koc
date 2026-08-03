/**
 * `buildIcsContent`/`downloadIcs` sadece `gun` (gün adı) ve `gorevler[].{label,dakika}`
 * okur — bilerek `HaftalikGun`'ın (weeklyProgram.ts) TAMAMI değil, bu minimal alt küme
 * kullanılıyor. Böylece hem algoritmanın ürettiği haftalık program (`HaftalikGun[]`/
 * `HaftalikGunKimlikli[]`, ikisi de yapısal olarak uyar) HEM DE FAZ 6.3'teki manuel taslak
 * (`ManuelTaslakGun[]`) hiçbir dönüştürme/adaptasyon katmanına gerek kalmadan buraya verilebilir.
 */
export interface IcsGunu {
  gun: string;
  gorevler: { label: string; dakika: number }[];
}

const GUN_INDEX: Record<string, number> = { Pazartesi: 0, Salı: 1, Çarşamba: 2, Perşembe: 3, Cuma: 4, Cumartesi: 5, Pazar: 6 };
/** Görevler bu saatten başlayarak art arda (süreleriyle) yerleştirilir. */
const GUNLUK_BASLANGIC_SAATI = 16;

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function formatIcsDate(d: Date): string {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
}

function thisWeekMonday(): Date {
  const now = new Date();
  const gun = now.getDay(); // 0=Pazar, 1=Pazartesi, ...
  const pazartesiyeFark = gun === 0 ? -6 : 1 - gun;
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + pazartesiyeFark);
}

/** Haftalık programı, görevleri süreleriyle birlikte etkinlik olarak içeren bir .ics metnine çevirir. */
export function buildIcsContent(program: IcsGunu[]): string {
  const pazartesi = thisWeekMonday();
  const lines: string[] = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//YKS Kocu//Haftalik Program//TR", "CALSCALE:GREGORIAN"];
  const simdi = formatIcsDate(new Date());

  program.forEach((gun, gunIdx) => {
    const gunOfset = GUN_INDEX[gun.gun] ?? gunIdx;
    const gunTarihi = new Date(pazartesi.getFullYear(), pazartesi.getMonth(), pazartesi.getDate() + gunOfset);
    let cursor = new Date(gunTarihi.getFullYear(), gunTarihi.getMonth(), gunTarihi.getDate(), GUNLUK_BASLANGIC_SAATI, 0);

    gun.gorevler.forEach((gorev, gorevIdx) => {
      const start = cursor;
      const end = new Date(start.getTime() + gorev.dakika * 60000);
      lines.push(
        "BEGIN:VEVENT",
        `UID:${gunTarihi.getTime()}-${gunIdx}-${gorevIdx}@ykskocu`,
        `DTSTAMP:${simdi}`,
        `DTSTART:${formatIcsDate(start)}`,
        `DTEND:${formatIcsDate(end)}`,
        `SUMMARY:${gorev.label}`,
        "END:VEVENT"
      );
      cursor = end;
    });
  });

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function downloadIcs(program: IcsGunu[], filename = "yks-haftalik-program.ics") {
  const content = buildIcsContent(program);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
