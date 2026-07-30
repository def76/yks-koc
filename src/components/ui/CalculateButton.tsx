import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

type Status = "idle" | "loading" | "done";

interface CalculateButtonProps {
  label?: string;
  onDone?: () => void;
  className?: string;
  disabled?: boolean;
}

// Gerçek hesaplama zaten anlık (senkron) çalışıyor; buradaki spinner/✓ adımları
// sonucu bulmak için beklemiyor, sadece butona basmanın hoş bir geri bildirimi.
export function CalculateButton({ label = "Hesapla", onDone, className = "", disabled = false }: CalculateButtonProps) {
  const [status, setStatus] = useState<Status>("idle");
  const timers = useRef<number[]>([]);

  useEffect(
    () => () => {
      timers.current.forEach((id) => window.clearTimeout(id));
    },
    []
  );

  function handleClick() {
    if (status !== "idle" || disabled) return;
    setStatus("loading");
    timers.current.push(
      window.setTimeout(() => {
        setStatus("done");
        onDone?.();
        timers.current.push(window.setTimeout(() => setStatus("idle"), 1000));
      }, 550)
    );
  }

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      disabled={status !== "idle" || disabled}
      whileTap={{ scale: 0.94 }}
      className={`relative flex min-w-[136px] items-center justify-center gap-2 rounded-full bg-accent px-[22px] py-3 font-sans text-sm font-semibold text-accentText disabled:cursor-default disabled:opacity-35 ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {status === "idle" && (
          <motion.span
            key="label"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
          >
            {label} →
          </motion.span>
        )}
        {status === "loading" && (
          <motion.span
            key="spinner"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={{ duration: 0.15 }}
            className="h-[18px] w-[18px] animate-spin rounded-full border-2 border-white/35 border-t-white"
          />
        )}
        {status === "done" && (
          <motion.span
            key="check"
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.4 }}
            transition={{ type: "spring", bounce: 0.5, duration: 0.4 }}
            className="text-[17px] font-bold leading-none"
          >
            ✓
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
