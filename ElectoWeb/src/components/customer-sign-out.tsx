"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function CustomerSignOut({ locale, label }: { locale: string; label: string }) {
  const router = useRouter();
  const [error, setError] = useState("");

  async function signOut() {
    setError("");
    try {
      const response = await fetch("/api/auth/customer/logout", { method: "POST" });
      if (!response.ok) throw new Error("Unable to sign out.");
      router.push(`/${locale}`);
      router.refresh();
    } catch {
      setError(locale === "ar" ? "تعذر تسجيل الخروج." : "Unable to sign out.");
    }
  }

  return <>
    <button className="button button-outline" onClick={signOut}>{label}</button>
    {error && <p className="form-error" role="alert">{error}</p>}
  </>;
}
