"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { browserClient } from "@/lib/supabase/browser";
import { supabaseConfigured } from "@/lib/supabase/config";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { appUrl } from "@/lib/utils";

export function AuthForm({ register, next, callbackError }: { register: boolean; next: string; callbackError: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(callbackError ? "Sesi autentikasi tidak dapat diselesaikan. Silakan coba lagi." : "");
  const [success, setSuccess] = useState(false);
  const callback = appUrl() + "/auth/callback?next=" + encodeURIComponent(next);

  async function login(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setBusy(true);
    setSuccess(false);
    setMessage("");
    try {
      const client = browserClient();
      if (!event) {
        const { error } = await client.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback } });
        if (error) throw error;
        return;
      }
      const fields = new FormData(event.currentTarget);
      const email = String(fields.get("email"));
      const password = String(fields.get("password"));
      const { data, error } = register
        ? await client.auth.signUp({ email, password, options: { emailRedirectTo: callback } })
        : await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (register && !data.session) {
        setSuccess(true);
        setMessage("Periksa email untuk mengonfirmasi akun Anda.");
      } else {
        router.replace(data.user?.app_metadata.sejoli_role === "admin" ? "/dashboard/admin" : next);
        router.refresh();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Autentikasi gagal. Silakan coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="auth-card">
    <h1>{register ? "Buat akun Sejoli" : "Masuk ke Sejoli"}</h1>
    {!supabaseConfigured && <p className="notice">Konfigurasi Supabase diperlukan untuk masuk atau mendaftar.</p>}
    {process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true" && <>
      <Button variant="outline" className="w-full" type="button" disabled={busy || !supabaseConfigured} onClick={() => void login()}>
        Lanjutkan dengan Google
      </Button>
      <div className="auth-divider"><span>atau dengan email</span></div>
    </>}
    <form className="form-stack" onSubmit={login}>
      <Field label="Email"><input name="email" type="email" required autoComplete="email" placeholder="nama@email.com" /></Field>
      <Field label="Kata sandi"><input name="password" type="password" minLength={register ? 8 : 1} required
        autoComplete={register ? "new-password" : "current-password"} placeholder={register ? "Minimal 8 karakter" : "Kata sandi Anda"} /></Field>
      {message && <p role={success ? "status" : "alert"} className={success ? "notice" : "notice error"}>{message}</p>}
      <Button disabled={busy || !supabaseConfigured}>{busy ? "Memproses…" : register ? "Daftar" : "Masuk"}</Button>
    </form>
    <p className="text-center">{register ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
      <Link className="text-link" href={(register ? "/login" : "/daftar") + "?next=" + encodeURIComponent(next)}>
        {register ? "Masuk" : "Daftar"}
      </Link>
    </p>
  </div>;
}
