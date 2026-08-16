import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/hooks/useAuth";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { reportKayitConversion } from "@/lib/googleAds";

const schema = z
  .object({
    email: z.string().min(1, "E-posta gerekli").email("Geçerli bir e-posta gir"),
    password: z.string().min(6, "En az 6 karakter"),
    confirmPassword: z.string().min(1, "Şifreni tekrar gir"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Şifreler eşleşmiyor",
    path: ["confirmPassword"],
  });

type FormValues = z.infer<typeof schema>;

interface RegisterFormProps {
  redirectTo?: string | null;
}

export function RegisterForm({ redirectTo }: RegisterFormProps = {}) {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    setServerError("");
    const { data, error } = await signUp(values.email, values.password);
    if (error) {
      setServerError(error.message);
      return;
    }
    // Supabase, e-posta zaten kayıtlıysa (enumeration koruması nedeniyle) hata
    // döndürmeden aynı kullanıcıyı `identities: []` ile geri verebilir — bu
    // gerçek bir yeni kayıt değil, dönüşüm olarak sayılmamalı.
    const yeniKayit = Boolean(data.user) && (data.user?.identities?.length ?? 0) > 0;
    if (yeniKayit) reportKayitConversion();
    navigate("/kayit-basarili", { state: redirectTo ? { redirectTo } : undefined });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-2.5">
      <div>
        <Input type="email" placeholder="E-posta" autoComplete="email" {...register("email")} />
        {errors.email && <div className="mt-1 text-xs text-negative">{errors.email.message}</div>}
      </div>
      <div>
        <Input type="password" placeholder="Şifre (en az 6 karakter)" autoComplete="new-password" {...register("password")} />
        {errors.password && <div className="mt-1 text-xs text-negative">{errors.password.message}</div>}
      </div>
      <div>
        <Input type="password" placeholder="Şifre (tekrar)" autoComplete="new-password" {...register("confirmPassword")} />
        {errors.confirmPassword && <div className="mt-1 text-xs text-negative">{errors.confirmPassword.message}</div>}
      </div>
      {serverError && <div className="text-xs text-negative">{serverError}</div>}
      <Button type="submit" variant="accent" disabled={isSubmitting} className="w-full">
        {isSubmitting ? "…" : "Hesap Oluştur"}
      </Button>
    </form>
  );
}
