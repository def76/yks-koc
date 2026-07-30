import type { ButtonHTMLAttributes } from "react";

type Variant = "solid" | "ghost" | "accent";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

const base =
  "font-sans text-sm font-semibold rounded-full px-[22px] py-3 cursor-pointer disabled:cursor-default disabled:opacity-35 transition-colors duration-200";

const variants: Record<Variant, string> = {
  solid: "bg-textPrimary text-bg border-none",
  ghost: "bg-transparent text-textPrimary border-[1.5px] border-borderStrong",
  accent: "bg-accent text-accentText border-none",
};

export function Button({ variant = "solid", className = "", ...props }: ButtonProps) {
  return <button className={`${base} ${variants[variant]} ${className}`} {...props} />;
}
