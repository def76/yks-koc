import { forwardRef, type HTMLAttributes } from "react";

export const Card = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function Card(
  { className = "", ...props },
  ref
) {
  return (
    <div
      ref={ref}
      className={`rounded-card border border-glassBorder bg-glass px-6 py-[22px] shadow-glass backdrop-blur-sm transition-all duration-200 ease-out hover:-translate-y-[5px] hover:scale-[1.02] ${className}`}
      {...props}
    />
  );
});
