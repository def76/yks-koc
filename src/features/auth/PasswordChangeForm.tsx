import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/hooks/useAuth";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

const schema = z
  .object({
    password: z.string().min(6, "En az 6 karakter"),
    confirmPassword: z.string().min(1, "Şifreni tekrar gir"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Şifreler eşleşmiyor",
    path: ["confirmPassword"],
  });

type FormValues = z.infer<typeof schema>;

export function PasswordChangeForm() {
  const { updatePassword } = useAuth();
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    setServerError("");
    setSuccess(false);
    const { error } = await updatePassword(values.password);
    if (error) {
      setServerError(error.message);
      return;
    }
    setSuccess(true);
    reset();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-2.5">
      <div>
        <Input type="password" placeholder="Yeni şifre (en az 6 karakter)" autoComplete="new-password" {...register("password")} />
        {errors.password && <div className="mt-1 text-xs text-negative">{errors.password.message}</div>}
      </div>
      <div>
        <Input type="password" placeholder="Yeni şifre (tekrar)" autoComplete="new-password" {...register("confirmPassword")} />
        {errors.confirmPassword && <div className="mt-1 text-xs text-negative">{errors.confirmPassword.message}</div>}
      </div>
      {serverError && <div className="text-xs text-negative">{serverError}</div>}
      {success && <div className="text-xs text-positive">Şifren güncellendi.</div>}
      <Button type="submit" variant="ghost" disabled={isSubmitting} className="w-full">
        {isSubmitting ? "…" : "Şifreyi Değiştir"}
      </Button>
    </form>
  );
}
