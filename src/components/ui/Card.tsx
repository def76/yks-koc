import { forwardRef, type HTMLAttributes } from "react";

export const Card = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function Card({ className = "", ...props }, ref) {
  return (
    <div
      ref={ref}
      className={`rounded-card border border-glassBorder bg-[var(--color-glass-light)] px-3 py-2.5 shadow-glass backdrop-blur-md transition-all duration-200 ease-out hover:-translate-y-[5px] hover:scale-[1.02] md:px-6 md:py-[22px] ${className}`}
      {...props}
    />
  );
});
