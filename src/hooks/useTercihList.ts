import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { tercihService } from "@/services/tercihService";
import type { TercihItem } from "@/types/tercih";
import type { NormalizedUniversite } from "@/types/university";

/** Tercih listesi, giriş yapılmışsa tercih_list ile senkron; guest'te local state. */
export function useTercihList() {
  const { user } = useAuth();
  const [list, setList] = useState<TercihItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!user) {
      setList([]);
      setLoaded(true);
      return;
    }
    setLoaded(false);
    tercihService
      .list(user.id)
      .then((rows) => {
        if (!cancelled) setList(rows);
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  function addToTercih(u: NormalizedUniversite) {
    setList((prev) => {
      if (prev.some((t) => t.id === u.id)) return prev;
      const item: TercihItem = { id: u.id, name: u.name, city: u.city, type: u.type, dept: u.dept, puanTuru: u.puanTuru, approxRank: u.approxRank, live: u.live };
      const next = [...prev, item];
      if (user) tercihService.add(user.id, item, next.length - 1).catch(() => {});
      return next;
    });
  }

  function removeItem(id: string) {
    setList((prev) => prev.filter((t) => t.id !== id));
    if (user) tercihService.remove(user.id, id).catch(() => {});
  }

  function moveItem(index: number, dir: number) {
    setList((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      if (user) tercihService.reorder(user.id, next.map((t) => t.id)).catch(() => {});
      return next;
    });
  }

  return { tercihList: list, loaded, addToTercih, removeItem, moveItem };
}
