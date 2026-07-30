import { useCountUp } from "@/hooks/useCountUp";

export function AnimatedNumber({ value, decimals = 2, duration }: { value: number; decimals?: number; duration?: number }) {
  const v = useCountUp(value, duration);
  return <>{v.toFixed(decimals)}</>;
}

/** Sıralama gibi tamsayı, tr-TR binlik ayraçlı, "~" önekli sayılar için. */
export function AnimatedRanking({ value, duration }: { value: number; duration?: number }) {
  const v = useCountUp(value, duration);
  return <>~{Math.round(v).toLocaleString("tr-TR")}</>;
}
