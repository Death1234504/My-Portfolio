"use client";

import { useState, type FormEvent } from "react";

type Settings = {
  name: string;
  currency: string;
  contactEmail: string | null;
  contactPhone: string | null;
  taxEnabled: boolean;
  taxRate: string;
  defaultShippingCost: string;
  freeShippingThreshold: string | null;
  codEnabled: boolean;
  shippingPolicy: string | null;
  returnPolicy: string | null;
};

export function StoreSettingsForm({ settings, locale }: { settings: Settings; locale: string }) {
  const ar = locale === "ar";
  const fr = locale === "fr";
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setPending(true);
    setError("");
    setSaved(false);
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...Object.fromEntries(values.entries()),
          taxEnabled: values.get("taxEnabled") === "on",
          codEnabled: values.get("codEnabled") === "on",
        }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Unable to save settings.");
      setSaved(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save settings.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="store-settings-form" onSubmit={submit}>
      <label>{ar ? "اسم المتجر" : fr ? "Nom de la boutique" : "Store name"}<input name="name" required maxLength={100} defaultValue={settings.name} /></label>
      <label>{ar ? "العملة" : fr ? "Devise" : "Currency"}<select name="currency" defaultValue={settings.currency}><option value="EGP">EGP</option><option value="USD">USD</option><option value="EUR">EUR</option><option value="SAR">SAR</option></select></label>
      <label>{ar ? "بريد التواصل" : fr ? "E-mail de contact" : "Contact email"}<input name="contactEmail" type="email" maxLength={254} defaultValue={settings.contactEmail ?? ""} /></label>
      <label>{ar ? "هاتف التواصل" : fr ? "Téléphone de contact" : "Contact phone"}<input name="contactPhone" maxLength={40} defaultValue={settings.contactPhone ?? ""} /></label>
      <label>{ar ? "تكلفة الشحن الافتراضية" : fr ? "Frais de livraison par défaut" : "Default shipping cost"}<input name="defaultShippingCost" type="number" min="0" step="0.01" required defaultValue={settings.defaultShippingCost} /></label>
      <label>{ar ? "حد الشحن المجاني" : fr ? "Seuil de livraison gratuite" : "Free shipping threshold"}<input name="freeShippingThreshold" type="number" min="0" step="0.01" defaultValue={settings.freeShippingThreshold ?? ""} /></label>
      <label>{ar ? "نسبة الضريبة" : fr ? "Taux de taxe" : "Tax rate (%)"}<input name="taxRate" type="number" min="0" max="100" step="0.01" required defaultValue={settings.taxRate} /></label>
      <label className="settings-checkbox"><input name="taxEnabled" type="checkbox" defaultChecked={settings.taxEnabled} />{ar ? "تفعيل الضريبة" : fr ? "Activer la taxe" : "Enable tax"}</label>
      <label className="settings-checkbox"><input name="codEnabled" type="checkbox" defaultChecked={settings.codEnabled} />{ar ? "تفعيل الدفع عند الاستلام" : fr ? "Activer le paiement à la livraison" : "Enable cash on delivery"}</label>
      <label className="settings-full">{ar ? "سياسة الشحن" : fr ? "Politique de livraison" : "Shipping policy"}<textarea name="shippingPolicy" rows={4} maxLength={5000} defaultValue={settings.shippingPolicy ?? ""} /></label>
      <label className="settings-full">{ar ? "سياسة الإرجاع" : fr ? "Politique de retour" : "Return policy"}<textarea name="returnPolicy" rows={4} maxLength={5000} defaultValue={settings.returnPolicy ?? ""} /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      {saved && <p className="admin-success">{ar ? "تم حفظ الإعدادات." : fr ? "Paramètres enregistrés." : "Settings saved."}</p>}
      <button className="button button-dark" type="submit" disabled={pending}>{pending ? "…" : ar ? "حفظ الإعدادات" : fr ? "Enregistrer" : "Save settings"}</button>
    </form>
  );
}
