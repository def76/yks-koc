import { Card } from "@/components/ui/Card";
import { ResetPasswordForm } from "@/features/auth/ResetPasswordForm";

export default function ResetPasswordPage() {
  return (
    <Card>
      <div className="mb-3.5 text-sm font-semibold text-textPrimary">Yeni Şifre Belirle</div>
      <ResetPasswordForm />
    </Card>
  );
}
