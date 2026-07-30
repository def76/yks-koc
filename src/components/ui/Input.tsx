import { forwardRef, type InputHTMLAttributes } from "react";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className = "", ...props },
  ref
) {
  return (
    <input
      ref={ref}
      className={`w-full rounded-input border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2.5 text-sm text-textPrimary outline-none transition-all duration-200 hover:border-accent hover:shadow-input-hover focus:border-accent focus:shadow-input-focus ${className}`}
      {...props}
    />
  );
});
