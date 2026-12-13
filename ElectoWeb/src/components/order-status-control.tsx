"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/locales";

const transitions: Record<string, string[]> = {
  PENDING: ["PROCESSING", "CANCELLED"],
  PAID: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

const labels: Record<string, Record<string, string>> = {
  PENDING: { ar: "قيد الانتظار", en: "Pending", fr: "En attente" },
  PAID: { ar: "تم الدفع", en: "Paid", fr: "Payée" },
  PROCESSING: { ar: "جاري التجهيز", en: "Processing", fr: "En préparation" },
  SHIPPED: { ar: "تم الشحن", en: "Shipped", fr: "Expédiée" },
  DELIVERED: { ar: "تم التسليم", en: "Delivered", fr: "Livrée" },
  CANCELLED: { ar: "ملغي", en: "Cancelled", fr: "Annulée" },
};

export function OrderStatusControl({
  id,
  status,
  locale,
}: {
  id: string;
  status: string;
  locale: Locale;
}) {
  const router = useRouter();
  const [nextStatus, setNextStatus] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const options = transitions[status] ?? [];

  async function save() {
    if (!nextStatus) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/orders/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        throw new Error(result.error ?? "Unable to update order.");
      }
      setNextStatus("");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update order.");
    } finally {
      setPending(false);
    }
  }

  if (!options.length) {
    return <span className="order-status-terminal">{labels[status]?.[locale] ?? status}</span>;
  }
  return (
    <div className="order-status-control">
      <select aria-label={locale === "ar" ? "الحالة الجديدة" : locale === "fr" ? "Nouvel état" : "New status"} value={nextStatus} onChange={(event) => setNextStatus(event.target.value)}>
        <option value="">{labels[status]?.[locale] ?? status}</option>
        {options.map((option) => <option value={option} key={option}>{labels[option]?.[locale] ?? option}</option>)}
      </select>
      <button type="button" className="text-button" disabled={!nextStatus || pending} onClick={() => void save()}>{pending ? "…" : locale === "ar" ? "تحديث" : locale === "fr" ? "Mettre à jour" : "Update"}</button>
      {error && <span className="form-error" role="alert">{error}</span>}
    </div>
  );
}
