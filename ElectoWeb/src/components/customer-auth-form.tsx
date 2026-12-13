"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/locales";

export function CustomerAuthForm({
  locale,
  mode,
  nextPath,
}: {
  locale: Locale;
  mode: "login" | "register";
  nextPath?: string;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const arabic = locale === "ar";
  const french = locale === "fr";
  const labels = {
    name: arabic ? "الاسم الكامل" : french ? "Nom complet" : "Full name",
    email: arabic ? "البريد الإلكتروني" : french ? "Adresse e-mail" : "Email address",
    password: arabic ? "كلمة المرور (٨ أحرف على الأقل)" : french ? "Mot de passe (8 caractères minimum)" : "Password (at least 8 characters)",
    submit: mode === "login"
      ? arabic ? "دخول" : french ? "Se connecter" : "Sign in"
      : arabic ? "إنشاء الحساب" : french ? "Créer un compte" : "Create account",
    switch: mode === "login"
      ? arabic ? "ليس لديك حساب؟ أنشئ حساباً" : french ? "Pas encore de compte ? Inscrivez-vous" : "New here? Create an account"
      : arabic ? "لديك حساب؟ سجل الدخول" : french ? "Déjà un compte ? Connectez-vous" : "Already have an account? Sign in",
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/auth/customer/${mode}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(Object.fromEntries(formData.entries())),
      });
      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        setError(result.error ?? "Unable to continue.");
        return;
      }
      router.push(nextPath === "checkout" ? `/${locale}/checkout` : `/${locale}/account`);
      router.refresh();
    } catch {
      setError(arabic ? "تعذر الاتصال. حاول مرة أخرى." : french ? "Connexion impossible. Réessayez." : "Could not connect. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <form className="form-grid" onSubmit={submit}>
        {mode === "register" && <label>{labels.name}<input name="name" required maxLength={100} autoComplete="name" /></label>}
        <label>{labels.email}<input name="email" type="email" required autoComplete="email" /></label>
        <label>{labels.password}<input name="password" type="password" required minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button button-dark button-wide" type="submit" disabled={pending}>
          {pending ? "…" : labels.submit}<span aria-hidden="true">↗</span>
        </button>
      </form>
      <Link className="back-link" href={`/${locale}/account/${mode === "login" ? "register" : "login"}${nextPath === "checkout" ? "?next=checkout" : ""}`}>{labels.switch}</Link>
    </>
  );
}
