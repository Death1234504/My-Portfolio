"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { getMessages, localeDirection, type Locale } from "@/lib/locales";

export function SetupWizard({ locale }: { locale: Locale }) {
  const messages = getMessages(locale);
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());
    try {
      const response = await fetch("/api/setup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        setError(result.error ?? messages.setupError);
        return;
      }
      router.push(`/${locale}/admin`);
      router.refresh();
    } catch {
      setError(messages.setupError);
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="onboarding-shell" lang={locale} dir={localeDirection(locale)}>
      <header className="onboarding-top">
        <Link className="wordmark" href={`/${locale}`}>souk<span>.</span></Link>
        <LocaleSwitcher locale={locale} />
      </header>
      <section className="setup-card">
        <span className="eyebrow">{locale === "ar" ? "خطوة واحدة للبدء" : locale === "fr" ? "Votre première étape" : "Your first step"}</span>
        <h1>{messages.setupTitle}</h1>
        <p className="muted">{messages.setupBody}</p>
        <form className="form-grid" onSubmit={submit}>
          <label>
            {messages.storeName}
            <input name="storeName" required maxLength={100} autoComplete="organization" />
          </label>
          <label>
            {messages.logoUrl}
            <input name="logoUrl" type="url" placeholder="https://" />
          </label>
          <div className="form-row">
            <label>
              {messages.defaultLanguage}
              <select name="defaultLocale" defaultValue={locale}>
                <option value="ar">العربية</option>
                <option value="en">English</option>
                <option value="fr">Français</option>
              </select>
            </label>
            <label>
              {messages.currencyLabel}
              <select name="currency" defaultValue="EGP">
                <option value="EGP">EGP — Egyptian pound</option>
                <option value="USD">USD — US dollar</option>
                <option value="EUR">EUR — Euro</option>
                <option value="SAR">SAR — Saudi riyal</option>
              </select>
            </label>
          </div>
          <div className="form-divider"><span>{locale === "ar" ? "حساب المدير" : locale === "fr" ? "Compte administrateur" : "Administrator account"}</span></div>
          <label>
            {messages.ownerName}
            <input name="ownerName" required maxLength={100} autoComplete="name" />
          </label>
          <label>
            {messages.email}
            <input name="email" type="email" required autoComplete="email" />
          </label>
          <label>
            {messages.password}
            <input name="password" type="password" required minLength={8} autoComplete="new-password" />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-dark button-wide" type="submit" disabled={pending}>
            {pending ? "…" : messages.setupButton}
            <span aria-hidden="true">↗</span>
          </button>
        </form>
        <p className="setup-footnote">
          {locale === "ar"
            ? "سيبدأ متجرك بقاعدة بيانات فارغة. لا منتجات أو أقسام تجريبية."
            : locale === "fr"
              ? "Votre boutique démarre avec une base de données vide, sans contenu de démonstration."
              : "Your store starts with a clean database—no demo products or categories."}
        </p>
      </section>
    </main>
  );
}
