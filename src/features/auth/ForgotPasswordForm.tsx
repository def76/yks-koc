import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/hooks/useAuth";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

const schema = z.object({
  email: z.string().min(1, "E-posta gerekli").email("Geçerli bir e-posta gir"),
});

type FormValues = z.infer<typeof schema>;

export function ForgotPasswordForm() {
  const { sendPasswordReset } = useAuth();
  const [serverError, setServerError] = useState("");
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    setServerError("");
    const { error } = await sendPasswordReset(values.email);
    if (error) {
      setServerError(error.message);
      return;
    }
    setSent(true);
  }

  if (sent) {
    return <div className="text-sm text-textSecondary">Şifre sıfırlama bağlantısı e-postana gönderildi.</div>;
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-2.5">
      <div>
        <Input type="email" placeholder="E-posta" autoComplete="email" {...register("email")} />
        {errors.email && <div className="mt-1 text-xs text-negative">{errors.email.message}</div>}
      </div>
      {serverError && <div className="text-xs text-negative">{serverError}</div>}
      <Button type="submit" variant="solid" disabled={isSubmitting} className="w-full">
        {isSubmitting ? "…" : "Sıfırlama Bağlantısı Gönder"}
      </Button>
    </form>
  );
}
