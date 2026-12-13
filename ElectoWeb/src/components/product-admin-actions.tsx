"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/locales";

export function ProductAdminActions({
  id,
  active,
  locale,
}: {
  id: string;
  active: boolean;
  locale: Locale;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const ar = locale === "ar";
  const fr = locale === "fr";

  async function update(url: string, method: "PATCH" | "DELETE", body?: object) {
    setError("");
    try {
      const response = await fetch(url, {
        method,
        headers: body ? { "content-type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        throw new Error(result.error ?? "Unable to update product.");
      }
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update product.");
    }
  }

  async function remove() {
    const confirmed = window.confirm(
      ar ? "هل تريد حذف هذا المنتج نهائياً؟" : fr ? "Supprimer définitivement ce produit ?" : "Permanently delete this product?",
    );
    if (confirmed) await update(`/api/products/${id}`, "DELETE");
  }

  return (
    <div className="product-admin-actions">
      <button type="button" className="text-button" onClick={() => void update(`/api/products/${id}`, "PATCH", { active: !active })}>
        {active ? ar ? "إخفاء" : fr ? "Masquer" : "Hide" : ar ? "إظهار" : fr ? "Afficher" : "Show"}
      </button>
      <button type="button" className="text-button danger-link" onClick={() => void remove()}>
        {ar ? "حذف" : fr ? "Supprimer" : "Delete"}
      </button>
      {error && <span className="form-error" role="alert">{error}</span>}
    </div>
  );
}
