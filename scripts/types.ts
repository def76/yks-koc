export type Alan = "sayisal" | "ea" | "sozel" | "dil";
export type Oturum = "TYT" | "AYT" | "YDT";

export interface Konu {
  id: string;
  oturum: Oturum;
  grup: string;
  ders: string;
  ad: string;
  sinif: 9 | 10 | 11 | 12 | null;
  alanlar: Alan[];
  /**
   * hesapla-sureler.ts tarafından doldurulur; script hiç çalışmadıysa bu üç alan yoktur.
   * konuAnlatimSureSaniye / soruCozumSureSaniye: o konuya eşleşen ilgili tipteki
   * videoların hoca bazında toplanıp hocalar arası medyanı alınmış süresi.
   * calismaSureSaniye: (konuAnlatimSureSaniye + soruCozumSureSaniye) * EK_CALISMA_KATSAYISI.
   */
  konuAnlatimSureSaniye?: number | null;
  soruCozumSureSaniye?: number | null;
  calismaSureSaniye?: number | null;
}

export type KaynakTip = "sifirdan-kamp" | "tekrar-kampi" | "soru-cozumu";
export type Tempo = "hizli" | "detayli";

export interface Kaynak {
  id: string;
  hoca: string;
  kanal: string;
  kanalUrl: string;
  /** DİKKAT: konular.json'daki "grup" değeriyle birebir aynı olmalı (ders değil, grup). */
  ders: string;
  /**
   * Opsiyonel. Doluysa konular.json'daki "ders" değeriyle birebir aynı olmalı
   * (ör. "Matematik") ve eşleştirme SADECE o ders'in konularıyla sınırlanır.
   * Boşsa "ders" alanındaki grubun tüm konuları aday olur. TYT'de bir grup
   * birden fazla dersi kapsadığında (Temel Matematik -> Matematik+Geometri,
   * Fen Bilimleri -> Fizik+Kimya+Biyoloji, Sosyal Bilimler -> Tarih+Coğrafya+
   * Felsefe+Din Kültürü) playlist tek bir dersi işliyorsa bunu doldur.
   */
  altDers?: string;
  playlistId: string;
  playlistUrl: string;
  tip: KaynakTip;
  tempo: Tempo;
  sonKontrol: string;
}

export type EslesmeGuveni = "yuksek" | "dusuk" | "manuel";

/**
 * konu-anlatimi | soru-cozumu | tekrar | tanitim | shorts — bkz. scripts/lib/classify.ts.
 * Varsayılan (hiçbir kural eşleşmezse) "konu-anlatimi"dir. match-videos.ts
 * tarafından her çalıştırmada başlıktan yeniden hesaplanır (eslesmeGuveni'nin
 * aksine elle düzeltilecek bir "manuel" durumu yok).
 */
export type VideoTipi = "konu-anlatimi" | "soru-cozumu" | "tekrar" | "tanitim" | "shorts";

export interface VideoKaydi {
  videoId: string;
  kaynakId: string;
  baslik: string;
  sureSaniye: number;
  sira: number;
  videoTipi: VideoTipi;
  konuId: string | null;
  eslesmeGuveni: EslesmeGuveni | null;
  /**
   * true ise: bu video TYT olarak etiketlenmiş bir kaynakta geçiyor ama
   * içeriği aslında AYT'ye ait (bkz. data/kapsam-disi-konular.json). Eşleştirme
   * denenmez (konuId: null kalır) ve eslesmeyen-videolar.md raporuna girmez.
   */
  kapsamDisi: boolean;
}
