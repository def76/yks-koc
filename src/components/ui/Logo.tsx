interface LogoProps {
  /** İkon boyutu (px). Yazı bu boyuma göre orantılı ölçeklenir. */
  size?: number;
  /** false ise sadece pusula ikonu gösterilir (ör. favicon/dar alanlar), "YKSPusulan" yazısı yok. */
  showWordmark?: boolean;
  className?: string;
}

/**
 * YKSPusulan marka işareti: koyu/açık temaya göre değişen pusula logosu (`public/logo-dark.png`
 * mavi — koyu tema, `public/logo-light.png` kırmızı — açık tema) + "YKS"+"Pusulan" wordmark'ı.
 * Tema geçişi `index.css`'teki `.logo-dark-only`/`.logo-light-only` ile SAF CSS üzerinden
 * (bkz. `<html>`'in `.light` class'ı, useTheme.ts) — React state'i/prop'a gerek yok, diğer tüm
 * tema renkleriyle AYNI mekanizma.
 */
export function Logo({ size = 28, showWordmark = true, className = "" }: LogoProps) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <img src="/logo-dark.png" alt="YKSPusulan" width={size} height={size} className="logo-dark-only shrink-0" />
      <img src="/logo-light.png" alt="YKSPusulan" width={size} height={size} className="logo-light-only shrink-0" />
      {showWordmark && (
        <span className="font-sora text-[15px] font-bold tracking-tight text-textPrimary">
          YKS<span className="text-accent">Pusulan</span>
        </span>
      )}
    </div>
  );
}
