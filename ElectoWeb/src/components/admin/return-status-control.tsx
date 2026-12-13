"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/locales";

const transitions: Record<string, string[]> = {
  REQUESTED: ["APPROVED", "REJECTED"],
  APPROVED: ["RECEIVED", "REJECTED"],
  REJECTED: [],
  RECEIVED: [],
  REFUNDED: [],
};
const labels: Record<string, Record<string, string>> = {
  REQUESTED: { ar: "جديد", en: "Requested", fr: "Demandé" },
  APPROVED: { ar: "موافق عليه", en: "Approved", fr: "Approuvé" },
  REJECTED: { ar: "مرفوض", en: "Rejected", fr: "Refusé" },
  RECEIVED: { ar: "تم الاستلام وإعادة المخزون", en: "Received and restocked", fr: "Reçu et remis en stock" },
  REFUNDED: { ar: "تم رد المبلغ", en: "Refunded", fr: "Remboursé" },
};

export function ReturnStatusControl({ id, status, locale }: { id: string; status: string; locale: Locale }) {
  const router = useRouter();
  const [nextStatus, setNextStatus] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const options = transitions[status] ?? [];
  if (!options.length) return <span className="order-status-terminal">{labels[status]?.[locale] ?? status}</span>;

  async function save() {
    if (!nextStatus) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/returns/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Unable to update return.");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update return.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="order-status-control">
      <select value={nextStatus} onChange={(event) => setNextStatus(event.target.value)} aria-label={locale === "ar" ? "حالة الإرجاع" : locale === "fr" ? "État du retour" : "Return status"}>
        <option value="">{labels[status]?.[locale] ?? status}</option>
        {options.map((option) => <option value={option} key={option}>{labels[option]?.[locale] ?? option}</option>)}
      </select>
      <button type="button" className="text-button" disabled={!nextStatus || pending} onClick={() => void save()}>{pending ? "…" : locale === "ar" ? "تحديث" : locale === "fr" ? "Mettre à jour" : "Update"}</button>
      {error && <span className="form-error" role="alert">{error}</span>}
    </div>
  );
}
