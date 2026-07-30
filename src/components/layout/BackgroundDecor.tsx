// Sabit, tıklanamaz bir arkaplan katmanı: ince bir grid + çok hafif hareket
// eden, bulanık renkli toplar. Kartların cam efektiyle (backdrop-blur)
// birlikte güzel dursun diye tasarlandı — arkada renkli bir şey olmadan
// blur görsel olarak fark edilmiyordu.
export function BackgroundDecor() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-grid" />
      <div className="absolute -left-24 -top-24 h-[420px] w-[420px] animate-blob1 rounded-full bg-blue-500/40 blur-[90px]" />
      <div className="absolute -right-28 top-1/3 h-[460px] w-[460px] animate-blob2 rounded-full bg-purple-500/40 blur-[90px]" />
      <div className="absolute -bottom-28 left-1/4 h-[420px] w-[420px] animate-blob3 rounded-full bg-teal-400/40 blur-[90px]" />
    </div>
  );
}
