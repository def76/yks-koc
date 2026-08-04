import type { ThemeName } from "@/types/theme";

// Sabit, tıklanamaz bir arkaplan katmanı: ince bir grid + çok hafif, yavaş
// hareket eden bulanık ışık topları. Kartların cam efektiyle (backdrop-blur)
// birlikte güzel dursun diye tasarlandı — arkada renkli bir şey olmadan blur
// görsel olarak fark edilmiyordu. Koyu ve açık tema aynı yapıyı (grid + süzülen
// toplar) paylaşır ama kendi paletiyle: koyu tema mavi/mor/turkuaz, açık tema
// kırmızı/pembe/altın.
export function BackgroundDecor({ theme }: { theme: ThemeName }) {
  if (theme === "light") {
    return (
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-white to-[#eef0f2]" />
        <div className="absolute inset-0 bg-grid" />
        <div className="absolute -left-40 -top-40 h-[620px] w-[620px] animate-blob1 rounded-full bg-red-400/35 blur-[110px]" />
        <div className="absolute -right-44 top-1/4 h-[600px] w-[600px] animate-blob2 rounded-full bg-pink-400/30 blur-[110px]" />
        <div className="absolute -bottom-44 left-1/4 h-[640px] w-[640px] animate-blob3 rounded-full bg-amber-400/35 blur-[110px]" />
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-grid" />
      <div className="absolute -left-24 -top-24 h-[420px] w-[420px] animate-blob1 rounded-full bg-blue-500/40 blur-[90px]" />
      <div className="absolute -right-28 top-1/3 h-[460px] w-[460px] animate-blob2 rounded-full bg-purple-500/40 blur-[90px]" />
      <div className="absolute -bottom-28 left-1/4 h-[420px] w-[420px] animate-blob3 rounded-full bg-teal-400/40 blur-[90px]" />
    </div>
  );
}
