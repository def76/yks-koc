import { AVATAR_PRESETS } from "@/constants/avatarPresets";

interface AvatarProps {
  avatarUrl?: string | null;
  avatarEmoji?: string | null;
  size?: number;
}

export function Avatar({ avatarUrl, avatarEmoji, size = 36 }: AvatarProps) {
  const style = { width: size, height: size };

  if (avatarUrl) {
    return <img src={avatarUrl} alt="Profil fotoğrafı" style={style} className="rounded-full object-cover" />;
  }

  const preset = AVATAR_PRESETS.find((p) => p.key === avatarEmoji);
  if (preset) {
    return (
      <div
        style={{ ...style, backgroundColor: preset.bg, fontSize: size * 0.55 }}
        className="flex shrink-0 items-center justify-center rounded-full"
      >
        {preset.emoji}
      </div>
    );
  }

  return (
    <div style={{ ...style, fontSize: size * 0.5 }} className="flex shrink-0 items-center justify-center rounded-full bg-border text-textMuted">
      👤
    </div>
  );
}
