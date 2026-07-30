import type { TopicStatusDb } from "@/supabase/types";

const STYLES: Record<TopicStatusDb, string> = {
  baslanmadi: "border-borderStrong bg-transparent text-textSecondary",
  devam_ediyor: "border-accent border-dashed bg-transparent text-accent",
  tamamlandi: "border-positive bg-positive text-white line-through",
};

interface TopicStatusPillProps {
  topic: string;
  status: TopicStatusDb;
  onClick: () => void;
}

/** Tıklandıkça başlanmadı → devam ediyor → tamamlandı → başlanmadı döngüsü. */
export function TopicStatusPill({ topic, status, onClick }: TopicStatusPillProps) {
  return (
    <button onClick={onClick} className={`rounded-full border px-2.5 py-[5px] text-[11.5px] font-sans ${STYLES[status]}`}>
      {topic}
    </button>
  );
}
