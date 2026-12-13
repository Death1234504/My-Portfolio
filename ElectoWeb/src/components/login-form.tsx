"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { getMessages, type Locale } from "@/lib/locales";

export function LoginForm({ locale }: { locale: Locale }) {
  const messages = getMessages(locale);
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(Object.fromEntries(formData.entries())),
      });
      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        setError(result.error ?? "Unable to sign in.");
        return;
      }
      router.push(`/${locale}/admin`);
      router.refresh();
    } catch {
      setError(locale === "ar" ? "تعذر الاتصال. حاول مرة أخرى." : "Could not connect. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="form-grid" onSubmit={submit}>
      <label>{messages.email}<input name="email" type="email" required autoComplete="email" /></label>
      <label>{locale === "ar" ? "كلمة المرور" : locale === "fr" ? "Mot de passe" : "Password"}<input name="password" type="password" required autoComplete="current-password" /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-dark button-wide" type="submit" disabled={pending}>
        {pending ? "…" : messages.loginButton}<span aria-hidden="true">↗</span>
      </button>
    </form>
  );
}
