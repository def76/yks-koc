import { apiGet } from "@/lib/apiClient";
import type { UniversiteAraResponse, ProgramDetay, ProgramNetlerResponse } from "@/types/university";

// Bu modül dışında hiçbir yerin doğrudan FastAPI'ye (YÖK Atlas proxy'si)
// fetch atmaması gerekir — Supabase'e konuşan diğer tüm servisler
// supabase/client.ts üzerinden gider, bu ayrım modül sınırında zorlanır.
export const yokAtlasService = {
  search(params: { universite?: string; bolum?: string; il?: string; limit?: number }) {
    return apiGet<UniversiteAraResponse>("/universite-ara", params);
  },
  getProgram(kilavuzKodu: string) {
    return apiGet<ProgramDetay>(`/program/${kilavuzKodu}`);
  },
  getProgramNetler(kilavuzKodu: string) {
    return apiGet<ProgramNetlerResponse>(`/program/${kilavuzKodu}/netler`);
  },
  listUniversities() {
    return apiGet<unknown>("/universiteler");
  },
};
