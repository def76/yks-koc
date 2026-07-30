import { useRef, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { AVATAR_PRESETS } from "@/constants/avatarPresets";
import { useAuth } from "@/hooks/useAuth";
import { useProfileSettings } from "@/hooks/useProfileSettings";
import { avatarService } from "@/services/avatarService";

export function AvatarPicker() {
  const { user } = useAuth();
  const { profile, updateSetting } = useProfileSettings();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  function selectEmoji(key: string) {
    updateSetting({ avatar_emoji: key, avatar_url: null });
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;
    setError("");
    setUploading(true);
    try {
      const url = await avatarService.upload(user.id, file);
      updateSetting({ avatar_url: url, avatar_emoji: null });
    } catch {
      setError("Fotoğraf yüklenemedi, tekrar dener misin?");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <div className="mb-3 flex items-center gap-3">
        <Avatar avatarUrl={profile?.avatar_url} avatarEmoji={profile?.avatar_emoji} size={56} />
        <div className="text-[12.5px] text-textSecondary">Profil fotoğrafın — bir hayvan seç ya da kendi fotoğrafını yükle.</div>
      </div>

      <div className="mb-3 grid grid-cols-7 gap-2">
        {AVATAR_PRESETS.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => selectEmoji(p.key)}
            className={`flex items-center justify-center rounded-full py-1.5 text-lg transition-transform hover:scale-110 ${
              profile?.avatar_emoji === p.key ? "ring-2 ring-accent ring-offset-2 ring-offset-bg" : ""
            }`}
            style={{ backgroundColor: p.bg }}
          >
            {p.emoji}
          </button>
        ))}
      </div>

      <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={uploading}
        className="w-full rounded-input border-[1.5px] border-borderStrong bg-cardRaised px-3 py-2 text-xs font-semibold text-textPrimary disabled:opacity-60"
      >
        {uploading ? "Yükleniyor…" : "Kendi Fotoğrafını Yükle"}
      </button>
      {error && <div className="mt-2 text-[11.5px] text-negative">{error}</div>}
    </div>
  );
}
