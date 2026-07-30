import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { profileService } from "@/services/profileService";
import type { ProfileRow } from "@/supabase/types";

/**
 * profiles tablosundaki ayarları (track/exam_date/daily_hours/months_left/
 * show_targets) okur/yazar. Giriş yapılmamışsa sadece bileşenin kendi local
 * state'iyle çalışılır — bu hook sadece giriş yapılmışken Supabase'e
 * senkronlar, guest kullanım hiç etkilenmez.
 */
export function useProfileSettings() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!user) {
      setProfile(null);
      setLoaded(true);
      return;
    }
    setLoaded(false);
    profileService
      .get(user.id)
      .then((p) => {
        if (!cancelled) setProfile(p);
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const updateSetting = useCallback(
    (patch: Partial<ProfileRow>) => {
      setProfile((prev) => (prev ? { ...prev, ...patch } : prev));
      if (user) profileService.update(user.id, patch).catch((err) => console.error("Profil güncellenemedi:", err));
    },
    [user]
  );

  return { profile, loaded, updateSetting, isLoggedIn: Boolean(user) };
}
