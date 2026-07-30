import { Card } from "@/components/ui/Card";
import { ForgotPasswordForm } from "@/features/auth/ForgotPasswordForm";

export default function ForgotPasswordPage() {
  return (
    <Card>
      <div className="mb-3.5 text-sm font-semibold text-textPrimary">Şifreni Sıfırla</div>
      <ForgotPasswordForm />
    </Card>
  );
}
