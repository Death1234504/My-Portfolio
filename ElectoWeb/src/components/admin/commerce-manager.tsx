"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/locales";

type Carrier = { id: string; name: string; trackingUrlTemplate: string | null; active: boolean };
type Rate = {
  id: string;
  governorate: string;
  city: string | null;
  price: string;
  active: boolean;
  carrier: { id: string; name: string } | null;
};
type Coupon = {
  id: string;
  code: string;
  type: "PERCENTAGE" | "FIXED" | "FREE_SHIPPING";
  value: string;
  minimumOrder: string | null;
  maximumUses: number | null;
  maximumUsesPerCustomer: number;
  totalUses: number;
  startsAt: string | null;
  endsAt: string | null;
  active: boolean;
};

export function CommerceManager({ locale }: { locale: Locale }) {
  const ar = locale === "ar";
  const fr = locale === "fr";
  const [carriers, setCarriers] = useState<Carrier[]>([]);
  const [rates, setRates] = useState<Rate[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setError("");
    try {
      const [shippingResponse, couponResponse] = await Promise.all([
        fetch("/api/admin/shipping"),
        fetch("/api/admin/coupons"),
      ]);
      const shipping = (await shippingResponse.json()) as { carriers?: Carrier[]; rates?: Rate[]; error?: string };
      const couponData = (await couponResponse.json()) as { coupons?: Coupon[]; error?: string };
      if (!shippingResponse.ok || !couponResponse.ok) {
        throw new Error(shipping.error ?? couponData.error ?? "Unable to load store settings.");
      }
      setCarriers(shipping.carriers ?? []);
      setRates(shipping.rates ?? []);
      setCoupons(couponData.coupons ?? []);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load store settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  async function create(
    event: FormEvent<HTMLFormElement>,
    endpoint: string,
    convert: (data: Record<string, FormDataEntryValue>) => Record<string, unknown> = (data) => data,
  ) {
    event.preventDefault();
    setError("");
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(convert(data)),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Unable to save changes.");
      form.reset();
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save changes.");
    }
  }

  async function setActive(endpoint: string, kind: string, id: string, active: boolean) {
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind, id, active }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Unable to update status.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update status.");
    }
  }

  const money = (value: string) => value;
  const statusLabel = (active: boolean) => active
    ? ar ? "مفعّل" : fr ? "Actif" : "Active"
    : ar ? "متوقف" : fr ? "Inactif" : "Inactive";

  return (
    <div className="commerce-manager">
      {error && <p className="form-error" role="alert">{error}</p>}
      {loading && <p className="muted">{ar ? "جارٍ التحميل..." : fr ? "Chargement..." : "Loading..."}</p>}
      <section className="admin-panel">
        <div className="panel-heading"><div><span className="eyebrow">{ar ? "التوصيل" : fr ? "Livraison" : "Delivery"}</span><h2>{ar ? "شركات الشحن والمناطق" : fr ? "Transporteurs et zones" : "Carriers and delivery zones"}</h2></div></div>
        <div className="commerce-forms">
          <form className="commerce-form" onSubmit={(event) => void create(event, "/api/admin/shipping")}>
            <h3>{ar ? "إضافة شركة شحن" : fr ? "Ajouter un transporteur" : "Add a carrier"}</h3>
            <label>{ar ? "الاسم" : fr ? "Nom" : "Name"}<input name="name" required maxLength={100} /></label>
            <label>{ar ? "رابط التتبع (اختياري، استخدم {tracking})" : fr ? "URL de suivi (facultatif, utiliser {tracking})" : "Tracking URL (optional; use {tracking})"}<input name="trackingUrlTemplate" maxLength={500} placeholder="https://carrier.example/track/{tracking}" /></label>
            <input type="hidden" name="kind" value="carrier" />
            <button className="button button-dark" type="submit">{ar ? "إضافة الشركة" : fr ? "Ajouter" : "Add carrier"}</button>
          </form>
          <form className="commerce-form" onSubmit={(event) => void create(event, "/api/admin/shipping", (data) => ({
            ...data,
            kind: "rate",
          }))}>
            <h3>{ar ? "إضافة سعر توصيل" : fr ? "Ajouter un tarif" : "Add a delivery rate"}</h3>
            <label>{ar ? "المحافظة" : fr ? "Région" : "Governorate"}<input name="governorate" required maxLength={100} /></label>
            <label>{ar ? "المدينة (اختياري)" : fr ? "Ville (facultatif)" : "City (optional)"}<input name="city" maxLength={100} /></label>
            <label>{ar ? "السعر" : fr ? "Prix" : "Price"}<input name="price" type="number" min="0" step="0.01" required /></label>
            <label>{ar ? "شركة الشحن (اختياري)" : fr ? "Transporteur (facultatif)" : "Carrier (optional)"}<select name="carrierId" defaultValue=""><option value="">{ar ? "الشحن القياسي" : fr ? "Standard" : "Standard shipping"}</option>{carriers.filter((carrier) => carrier.active).map((carrier) => <option value={carrier.id} key={carrier.id}>{carrier.name}</option>)}</select></label>
            <button className="button button-dark" type="submit">{ar ? "إضافة السعر" : fr ? "Ajouter le tarif" : "Add rate"}</button>
          </form>
        </div>
        <div className="commerce-list">
          <h3>{ar ? "الشركات" : fr ? "Transporteurs" : "Carriers"}</h3>
          {carriers.length === 0 ? <p className="admin-success">{ar ? "لم تتم إضافة شركات شحن." : fr ? "Aucun transporteur ajouté." : "No carriers have been added."}</p> : carriers.map((carrier) => (
            <div className="commerce-row" key={carrier.id}>
              <span><strong>{carrier.name}</strong><small>{statusLabel(carrier.active)}{carrier.trackingUrlTemplate ? ` · ${ar ? "تتبع مفعّل" : fr ? "Suivi configuré" : "Tracking configured"}` : ""}</small></span>
              <button type="button" className="text-button" onClick={() => void setActive("/api/admin/shipping", "carrier", carrier.id, !carrier.active)}>{carrier.active ? ar ? "إيقاف" : fr ? "Désactiver" : "Deactivate" : ar ? "تفعيل" : fr ? "Activer" : "Activate"}</button>
            </div>
          ))}
          <h3>{ar ? "أسعار التوصيل" : fr ? "Tarifs" : "Delivery rates"}</h3>
          {rates.length === 0 ? <p className="admin-success">{ar ? "سيُستخدم سعر الشحن الافتراضي حتى إضافة مناطق." : fr ? "Le tarif par défaut s'applique tant qu'aucune zone n'est configurée." : "The default shipping price applies until zones are configured."}</p> : rates.map((rate) => (
            <div className="commerce-row" key={rate.id}>
              <span><strong>{rate.governorate}{rate.city ? ` · ${rate.city}` : ""}</strong><small>{rate.carrier?.name ?? (ar ? "الشحن القياسي" : fr ? "Standard" : "Standard shipping")} · {money(rate.price)} · {statusLabel(rate.active)}</small></span>
              <button type="button" className="text-button" onClick={() => void setActive("/api/admin/shipping", "rate", rate.id, !rate.active)}>{rate.active ? ar ? "إيقاف" : fr ? "Désactiver" : "Deactivate" : ar ? "تفعيل" : fr ? "Activer" : "Activate"}</button>
            </div>
          ))}
        </div>
      </section>

      <section className="admin-panel">
        <div className="panel-heading"><div><span className="eyebrow">{ar ? "التسويق" : fr ? "Marketing" : "Marketing"}</span><h2>{ar ? "الكوبونات" : fr ? "Codes promo" : "Coupons"}</h2></div></div>
        <form className="commerce-form coupon-form" onSubmit={(event) => void create(event, "/api/admin/coupons", (data) => ({
          ...data,
          maximumUses: data.maximumUses ? Number(data.maximumUses) : "",
          maximumUsesPerCustomer: Number(data.maximumUsesPerCustomer || 1),
        }))}>
          <label>{ar ? "الكود" : fr ? "Code" : "Code"}<input name="code" required maxLength={40} /></label>
          <label>{ar ? "نوع الخصم" : fr ? "Type de remise" : "Discount type"}<select name="type"><option value="PERCENTAGE">{ar ? "نسبة مئوية" : fr ? "Pourcentage" : "Percentage"}</option><option value="FIXED">{ar ? "مبلغ ثابت" : fr ? "Montant fixe" : "Fixed amount"}</option><option value="FREE_SHIPPING">{ar ? "شحن مجاني" : fr ? "Livraison gratuite" : "Free shipping"}</option></select></label>
          <label>{ar ? "القيمة (اكتب 0 للشحن المجاني)" : fr ? "Valeur (0 pour livraison gratuite)" : "Value (enter 0 for free shipping)"}<input name="value" type="number" min="0" step="0.01" required defaultValue="0" /></label>
          <label>{ar ? "الحد الأدنى للطلب" : fr ? "Commande minimale" : "Minimum order"}<input name="minimumOrder" type="number" min="0" step="0.01" /></label>
          <label>{ar ? "إجمالي الاستخدامات" : fr ? "Utilisations totales" : "Total uses"}<input name="maximumUses" type="number" min="1" step="1" /></label>
          <label>{ar ? "لكل عميل" : fr ? "Par client" : "Uses per customer"}<input name="maximumUsesPerCustomer" type="number" min="1" step="1" required defaultValue="1" /></label>
          <label>{ar ? "يبدأ (اختياري)" : fr ? "Début (facultatif)" : "Starts (optional)"}<input name="startsAt" type="datetime-local" /></label>
          <label>{ar ? "ينتهي (اختياري)" : fr ? "Fin (facultatif)" : "Ends (optional)"}<input name="endsAt" type="datetime-local" /></label>
          <button className="button button-dark" type="submit">{ar ? "إنشاء الكوبون" : fr ? "Créer le code" : "Create coupon"}</button>
        </form>
        <div className="commerce-list">
          {coupons.length === 0 ? <p className="admin-success">{ar ? "لم تتم إضافة كوبونات بعد." : fr ? "Aucun code promo pour le moment." : "No coupons yet."}</p> : coupons.map((coupon) => (
            <div className="commerce-row" key={coupon.id}>
              <span><strong>{coupon.code} · {coupon.type === "PERCENTAGE" ? `${coupon.value}%` : coupon.type === "FIXED" ? coupon.value : ar ? "شحن مجاني" : fr ? "Livraison offerte" : "Free shipping"}</strong><small>{statusLabel(coupon.active)} · {coupon.totalUses}{coupon.maximumUses ? ` / ${coupon.maximumUses}` : ""} {ar ? "استخدام" : fr ? "utilisation(s)" : "uses"}{coupon.minimumOrder ? ` · ${ar ? "حد أدنى" : fr ? "minimum" : "min."} ${coupon.minimumOrder}` : ""}</small></span>
              <button type="button" className="text-button" onClick={() => void setActive("/api/admin/coupons", "coupon", coupon.id, !coupon.active)}>{coupon.active ? ar ? "إيقاف" : fr ? "Désactiver" : "Deactivate" : ar ? "تفعيل" : fr ? "Activer" : "Activate"}</button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
