"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/locales";

type ReturnableItem = { id: string; productName: string; quantity: number };

export function CustomerReturnForm({
  orderId,
  items,
  locale,
}: {
  orderId: string;
  items: ReturnableItem[];
  locale: Locale;
}) {
  const router = useRouter();
  const ar = locale === "ar";
  const fr = locale === "fr";
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [reason, setReason] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      const response = await fetch(`/api/account/orders/${orderId}/returns`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          reason,
          customerNote,
          items: items
            .filter((item) => (quantities[item.id] ?? 0) > 0)
            .map((item) => ({ orderItemId: item.id, quantity: quantities[item.id] })),
        }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Unable to submit the return.");
      setReason("");
      setCustomerNote("");
      setQuantities({});
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to submit the return.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="account-section">
      <h2>{ar ? "طلب إرجاع" : fr ? "Demander un retour" : "Request a return"}</h2>
      <form className="return-form" onSubmit={submit}>
        {items.map((item) => (
          <label key={item.id}>
            <span>{item.productName} · {ar ? "تم الشراء" : fr ? "Acheté" : "Purchased"}: {item.quantity}</span>
            <input
              aria-label={ar ? `كمية الإرجاع ${item.productName}` : fr ? `Quantité à retourner ${item.productName}` : `Return quantity for ${item.productName}`}
              type="number"
              min="0"
              max={item.quantity}
              step="1"
              value={quantities[item.id] ?? 0}
              onChange={(event) => setQuantities((current) => ({ ...current, [item.id]: Number(event.target.value) }))}
            />
          </label>
        ))}
        <label>{ar ? "سبب الإرجاع" : fr ? "Motif du retour" : "Reason for return"}<input required maxLength={200} value={reason} onChange={(event) => setReason(event.target.value)} /></label>
        <label>{ar ? "تفاصيل إضافية (اختياري)" : fr ? "Détails supplémentaires (facultatif)" : "Additional details (optional)"}<textarea maxLength={1000} rows={3} value={customerNote} onChange={(event) => setCustomerNote(event.target.value)} /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button button-outline" type="submit" disabled={pending || !Object.values(quantities).some((quantity) => quantity > 0)}>{pending ? "…" : ar ? "إرسال طلب الإرجاع" : fr ? "Envoyer la demande" : "Submit return request"}</button>
      </form>
    </section>
  );
}
