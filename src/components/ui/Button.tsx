import type { ButtonHTMLAttributes } from "react";

/**
 * FAZ 8.2 — Global tasarım sistemi: birincil (accent/mavi), ikincil (solid/koyu, ghost/kenarlıklı),
 * tehlikeli (danger/kırmızı) ve başarı (success/yeşil) tek bir yerden yönetilir. Önceden
 * tehlikeli aksiyonlar (Sil vb.) her sayfada `ghost` + inline `!border-negative !text-negative`
 * override'ıyla ad-hoc kuruluyordu — artık `variant="danger"` tek doğru kaynak.
 */
type Variant = "solid" | "ghost" | "accent" | "danger" | "success";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

const base =
  "font-sans text-sm font-semibold rounded-full px-[22px] py-3 cursor-pointer disabled:cursor-default disabled:opacity-35 disabled:hover:scale-100 transition-[color,background-color,border-color,transform] duration-200 hover:scale-[1.03] active:scale-[0.98]";

const variants: Record<Variant, string> = {
  solid: "bg-textPrimary text-bg border-none",
  ghost: "bg-transparent text-textPrimary border-[1.5px] border-borderStrong hover:border-accent",
  accent: "bg-accent text-accentText border-none",
  danger: "bg-transparent text-negative border-[1.5px] border-negative hover:bg-negative hover:text-bg",
  success: "bg-transparent text-positive border-[1.5px] border-positive hover:bg-positive hover:text-bg",
};

export function Button({ variant = "solid", className = "", ...props }: ButtonProps) {
  return <button className={`${base} ${variants[variant]} ${className}`} {...props} />;
}
