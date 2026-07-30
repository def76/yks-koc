import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useProfileSettings } from "@/hooks/useProfileSettings";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { PasswordChangeForm } from "@/features/auth/PasswordChangeForm";
import { AvatarPicker } from "@/features/auth/AvatarPicker";
import { BadgePicker } from "@/features/badges/BadgePicker";

export function AccountDetails() {
  const { user, signOut } = useAuth();
  const { profile, updateSetting } = useProfileSettings();
  const [showPasswordForm, setShowPasswordForm] = useState(false);

  return (
    <div className="flex flex-col gap-3.5">
      <Card>
        <AvatarPicker />
      </Card>

      <Card>
        <TextField
          label="İsmin"
          type="text"
          value={profile?.display_name ?? ""}
          onChange={(v) => updateSetting({ display_name: v === "" ? null : v })}
          width={220}
          mono={false}
        />
      </Card>

      <Card>
        <BadgePicker />
      </Card>

      <Card>
        <div className="mb-1 text-sm font-semibold text-textPrimary">{user?.email}</div>
        <div className="mb-3.5 text-xs leading-relaxed text-textSecondary">
          Netlerin, tercih listen ve çalışma programın bu hesaba kaydediliyor. Başka bir cihazda aynı hesapla giriş yapıp kaldığın yerden
          devam edebilirsin.
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => setShowPasswordForm((v) => !v)} className="px-4 py-2 text-xs">
            {showPasswordForm ? "Kapat" : "Şifreyi Değiştir"}
          </Button>
          <Button variant="ghost" onClick={() => signOut()} className="px-4 py-2 text-xs">
            Çıkış Yap
          </Button>
        </div>
      </Card>
      {showPasswordForm && (
        <Card>
          <PasswordChangeForm />
        </Card>
      )}
    </div>
  );
}
