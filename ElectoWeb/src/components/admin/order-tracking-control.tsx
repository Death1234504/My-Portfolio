"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/locales";

type CarrierOption = {
  id: string;
  name: string;
  trackingUrlTemplate: string | null;
  active: boolean;
};

export function OrderTrackingControl({
  id,
  trackingNumber,
  carrierId,
  carriers,
  locale,
}: {
  id: string;
  trackingNumber: string | null;
  carrierId: string | null;
  carriers: CarrierOption[];
  locale: Locale;
}) {
  const router = useRouter();
  const ar = locale === "ar";
  const fr = locale === "fr";
  const [tracking, setTracking] = useState(trackingNumber ?? "");
  const [selectedCarrier, setSelectedCarrier] = useState(carrierId ?? "");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const template = carriers.find((carrier) => carrier.id === selectedCarrier)?.trackingUrlTemplate;

  async function save() {
    setError("");
    setPending(true);
    try {
      const response = await fetch(`/api/admin/orders/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          trackingNumber: tracking,
          shippingCarrierId: selectedCarrier || null,
        }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Unable to update tracking.");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update tracking.");
    } finally {
      setPending(false);
    }
  }

  const trackingUrl = template && tracking
    ? template.replace("{tracking}", encodeURIComponent(tracking))
    : null;

  return (
    <div className="order-tracking-control">
      <label>{ar ? "شركة الشحن" : fr ? "Transporteur" : "Carrier"}
        <select value={selectedCarrier} onChange={(event) => setSelectedCarrier(event.target.value)}>
          <option value="">{ar ? "بدون شركة" : fr ? "Aucun transporteur" : "No carrier"}</option>
          {carriers.map((carrier) => <option value={carrier.id} key={carrier.id} disabled={!carrier.active && carrier.id !== carrierId}>{carrier.name}{carrier.active ? "" : ` (${ar ? "متوقف" : fr ? "Inactif" : "Inactive"})`}</option>)}
        </select>
      </label>
      <label>{ar ? "رقم التتبع" : fr ? "Numéro de suivi" : "Tracking number"}
        <input value={tracking} onChange={(event) => setTracking(event.target.value)} maxLength={100} />
      </label>
      <button type="button" className="text-button" disabled={pending} onClick={() => void save()}>{pending ? "…" : ar ? "حفظ" : fr ? "Enregistrer" : "Save tracking"}</button>
      {trackingUrl && <a href={trackingUrl} target="_blank" rel="noreferrer">{ar ? "فتح التتبع" : fr ? "Suivre l'envoi" : "Open tracking"}</a>}
      {error && <span className="form-error" role="alert">{error}</span>}
    </div>
  );
}
