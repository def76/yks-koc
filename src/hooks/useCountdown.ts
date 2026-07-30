import { useEffect, useState } from "react";

export function useCountdown(targetDate: string) {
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
