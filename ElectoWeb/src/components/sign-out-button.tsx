"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function SignOutButton({ label, locale }: { label: string; locale: string }) {
  const router = useRouter();
  const [error, setError] = useState("");

  async function signOut() {
    setError("");
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ locale }),
      });
      if (!response.ok) throw new Error("Unable to sign out.");
      const result = (await response.json()) as { redirectTo: string };
      router.push(result.redirectTo);
      router.refresh();
    } catch {
      setError(locale === "ar" ? "تعذر تسجيل الخروج." : "Unable to sign out.");
    }
  }

  return <>
    <button className="sidebar-link" type="button" onClick={signOut}>
      ↪ <span>{label}</span>
    </button>
    {error && <span className="form-error" role="alert">{error}</span>}
  </>;
}
