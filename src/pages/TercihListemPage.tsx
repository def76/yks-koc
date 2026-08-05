import { Link } from "react-router-dom";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useTercihList } from "@/hooks/useTercihList";
import { useAuth } from "@/hooks/useAuth";

export default function TercihListemPage() {
  const { tercihList, moveItem, removeItem } = useTercihList();
  const { user } = useAuth();

  return (
    <div>
      <Card className="mb-3.5 text-xs leading-relaxed text-textSecondary">
        ÖSYM Aday İşlemleri ekranındaki tercih sırası mantığına benzer şekilde, üniversiteleri ekleyip sırasını değiştirebilirsin.
      </Card>
      {tercihList.length === 0 && !user && (
        <Card className="text-center">
          <div className="text-[13px] leading-relaxed text-textMuted">
            Tercih listeni görmek için giriş yapmalısın. Giriş yapmadan da tercih ekleyebilirsin, ama listeni görüntülemek ve kaydetmek
            için hesabına giriş yap.
          </div>
          <Link to="/hesabim" state={{ redirectTo: "/tercih-listem" }} className="mt-4 inline-block">
            <Button variant="accent">Giriş Yap</Button>
          </Link>
        </Card>
      )}
      {tercihList.length === 0 && user && (
        <Card className="text-center text-[13px] text-textMuted">Henüz tercih eklemedin. "Üniversiteler" sekmesinden ekleyebilirsin.</Card>
      )}
      {tercihList.map((t, i) => (
        <Card key={t.id} className="mb-2 flex items-center gap-3">
          <div className="min-w-6 font-mono text-lg font-semibold text-textPrimary">{i + 1}</div>
          <div className="flex-1">
            <div className="text-[13.5px] font-semibold text-accent">{t.name}</div>
            <div className="text-[11.5px] text-textPrimary">
              {t.dept} · {t.city}
            </div>
            <div className="mt-0.5 font-mono text-[10px] text-textMuted">Tercih Kodu: {100000000 + i * 137 + t.id.length}</div>
          </div>
          <div className="flex flex-col gap-1">
            <button
              onClick={() => moveItem(i, -1)}
              disabled={i === 0}
              className={`rounded-full border-[1.5px] border-borderStrong px-2 py-[3px] text-[11px] text-textPrimary ${i === 0 ? "opacity-30" : ""}`}
            >
              ↑
            </button>
            <button
              onClick={() => moveItem(i, 1)}
              disabled={i === tercihList.length - 1}
              className={`rounded-full border-[1.5px] border-borderStrong px-2 py-[3px] text-[11px] text-textPrimary ${
                i === tercihList.length - 1 ? "opacity-30" : ""
              }`}
            >
              ↓
            </button>
          </div>
          <Button variant="ghost" className="px-2.5 py-1.5 text-[11px]" onClick={() => removeItem(t.id)}>
            Sil
          </Button>
        </Card>
      ))}
    </div>
  );
}
