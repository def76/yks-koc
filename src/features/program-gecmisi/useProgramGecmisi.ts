import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { studyProgramService, type ProgramAgaci } from "@/services/studyProgramService";

/**
 * FAZ 6.2 — Program Geçmişi ekranının veri/aksiyon hook'u. Dashboard/Hedeflerim/Koç
 * Programı'nın okuduğu "aktif program" akışına (bkz. useKocProgramiState.getActiveProgram)
 * DOKUNMAZ — tamamen ayrı, kendi listesini kendi çeker. Aç/Arşivle/Sil/Kopyala sonrası
 * o üç ekran zaten kendi sayfalarında yeniden `getActiveProgram` çağırdığı için (mount'ta)
 * otomatik güncel görünür; burada ekstra bir senkronizasyon mekanizması KURULMAZ.
 */
export function useProgramGecmisi() {
  const { user, loading: authLoading } = useAuth();
  const isLoggedIn = !!user;
  const [programlar, setProgramlar] = useState<ProgramAgaci[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [islemSurenProgramId, setIslemSurenProgramId] = useState<string | null>(null);

  const yeniden = useCallback(() => {
    if (!user) {
      setProgramlar([]);
      setLoaded(true);
      return;
    }
    studyProgramService
      .getAllPrograms(user.id)
      .then((sonuc) => setProgramlar(sonuc))
      .catch((err) => console.error("Program geçmişi yüklenemedi:", err))
      .finally(() => setLoaded(true));
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    yeniden();
  }, [authLoading, yeniden]);

  async function handleAc(programId: string) {
    if (!user || islemSurenProgramId) return;
    setIslemSurenProgramId(programId);
    try {
      await studyProgramService.activateProgram(user.id, programId);
      yeniden();
    } catch (err) {
      console.error("Program aktifleştirilemedi:", err);
    } finally {
      setIslemSurenProgramId(null);
    }
  }

  async function handleArsivle(programId: string) {
    if (islemSurenProgramId) return;
    setIslemSurenProgramId(programId);
    try {
      await studyProgramService.archiveProgram(programId);
      yeniden();
    } catch (err) {
      console.error("Program arşivlenemedi:", err);
    } finally {
      setIslemSurenProgramId(null);
    }
  }

  async function handleSil(programId: string) {
    if (islemSurenProgramId) return;
    if (!window.confirm("Bu programı ve tüm günlerini/görevlerini kalıcı olarak silmek istediğine emin misin? Bu işlem geri alınamaz.")) return;
    setIslemSurenProgramId(programId);
    try {
      await studyProgramService.deleteProgram(programId);
      yeniden();
    } catch (err) {
      console.error("Program silinemedi:", err);
    } finally {
      setIslemSurenProgramId(null);
    }
  }

  async function handleKopyala(programId: string) {
    if (!user || islemSurenProgramId) return;
    setIslemSurenProgramId(programId);
    try {
      await studyProgramService.duplicateProgram(user.id, programId);
      yeniden();
    } catch (err) {
      console.error("Program kopyalanamadı:", err);
    } finally {
      setIslemSurenProgramId(null);
    }
  }

  /** FAZ 7.1 — programın adını değiştirir (kalem ikonu → inline edit → Kaydet). */
  async function handleAdDegistir(programId: string, yeniAd: string) {
    if (islemSurenProgramId) return;
    setIslemSurenProgramId(programId);
    try {
      await studyProgramService.updateProgramName(programId, yeniAd);
      yeniden();
    } catch (err) {
      console.error("Program adı güncellenemedi:", err);
    } finally {
      setIslemSurenProgramId(null);
    }
  }

  /**
   * FAZ 7.2 — programın notunu kaydeder (500ms debounce'lı otomatik kayıt, bkz.
   * ProgramDetayModal.tsx). Kart üzerindeki Aç/Arşivle/Sil butonlarını KİLİTLEMEZ
   * (bilerek `islemSurenProgramId` KULLANMIYOR) — kullanıcı yazarken kartlar donmasın.
   */
  async function handleNotKaydet(programId: string, notes: string) {
    try {
      await studyProgramService.updateProgramNotes(programId, notes);
      yeniden();
    } catch (err) {
      console.error("Program notu kaydedilemedi:", err);
    }
  }

  return {
    loaded: loaded && !authLoading,
    isLoggedIn,
    programlar,
    islemSurenProgramId,
    handleAc,
    handleArsivle,
    handleSil,
    handleKopyala,
    handleAdDegistir,
    handleNotKaydet,
  };
}
