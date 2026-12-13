"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { localizedProductName, type Locale } from "@/lib/locales";

type CartItem = { productId: string; quantity: number };
type PaymentMethod = "COD" | "PAYMOB" | "STRIPE";
type QuoteItem = {
  id: string;
  nameAr: string;
  nameEn: string;
  nameFr: string;
  price: string;
  stock: number;
  imageUrl: string | null;
  quantity: number;
};
type ShippingOption = { id: string; price: string; carrierName: string | null };
type CheckoutQuote = {
  items: QuoteItem[];
  currency: string;
  subtotal: string;
  shippingCost: string;
  taxAmount: string;
  discountAmount: string;
  total: string;
  coupon: { code: string; type: string; value: string } | null;
  shippingRateId: string | null;
  shippingOptions: ShippingOption[];
  paymentMethods: PaymentMethod[];
};
type Address = {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  governorate: string;
  postalCode: string | null;
};

export function CheckoutForm({
  locale,
  initialAddress,
}: {
  locale: Locale;
  initialAddress: Address | null;
}) {
  const router = useRouter();
  const ar = locale === "ar";
  const fr = locale === "fr";
  const [items, setItems] = useState<CartItem[]>([]);
  const [quote, setQuote] = useState<QuoteItem[]>([]);
  const [currency, setCurrency] = useState("EGP");
  const [subtotal, setSubtotal] = useState(0);
  const [shippingCost, setShippingCost] = useState(0);
  const [taxAmount, setTaxAmount] = useState(0);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [total, setTotal] = useState(0);
  const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>([]);
  const [shippingRateId, setShippingRateId] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [city, setCity] = useState(initialAddress?.city ?? "");
  const [governorate, setGovernorate] = useState(initialAddress?.governorate ?? "");
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>(["COD"]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadQuote() {
      try {
        const saved = window.localStorage.getItem("souk-cart");
        const parsed: unknown = saved ? JSON.parse(saved) : [];
        const cartItems = Array.isArray(parsed)
          ? parsed
              .filter(isCartLine)
              .map((line) => ({ productId: line.id, quantity: line.quantity }))
          : [];
        if (!cartItems.length) {
          if (active) setError(ar ? "سلتك فارغة." : fr ? "Votre panier est vide." : "Your bag is empty.");
          return;
        }
        const result = await requestCheckoutQuote({
          items: cartItems,
          locale,
          governorate: initialAddress?.governorate ?? "",
          city: initialAddress?.city ?? "",
        });
        if (active) {
          setItems(cartItems);
          applyQuote(result);
        }
      } catch (reason) {
        if (active) {
          setError(reason instanceof Error ? reason.message : "Unable to load your cart.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadQuote();
    return () => { active = false; };
  }, [ar, fr, initialAddress, locale]);

  const formattedPrice = (price: number) =>
    new Intl.NumberFormat(locale, { style: "currency", currency }).format(price);

  function applyQuote(result: CheckoutQuote) {
    setQuote(result.items);
    setCurrency(result.currency);
    setSubtotal(Number(result.subtotal));
    setShippingCost(Number(result.shippingCost));
    setTaxAmount(Number(result.taxAmount));
    setDiscountAmount(Number(result.discountAmount));
    setShippingOptions(result.shippingOptions);
    setShippingRateId(result.shippingRateId ?? "");
    setAppliedCoupon(result.coupon?.code ?? "");
    const methods = result.paymentMethods?.length ? result.paymentMethods : ["COD"];
    setPaymentMethods(methods);
    setPaymentMethod((current) => methods.includes(current) ? current : methods[0] ?? "COD");
    setTotal(Number(result.total));
  }

  async function refreshQuote(rateId = shippingRateId, code = couponCode) {
    if (!items.length) return;
    setError("");
    setLoading(true);
    try {
      const result = await requestCheckoutQuote({
        items,
        locale,
        governorate,
        city,
        shippingRateId: rateId || undefined,
        couponCode: code || undefined,
      });
      applyQuote(result);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to refresh your order total.");
    } finally {
      setLoading(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const formData = new FormData(event.currentTarget);
    const payload = {
      ...Object.fromEntries(formData.entries()),
      items,
      quotedPrices: quote.map((item) => ({ productId: item.id, price: item.price })),
      quotedCurrency: currency,
      quotedTotal: String(total),
      shippingRateId: shippingRateId || undefined,
      couponCode: appliedCoupon || undefined,
      locale,
      paymentMethod,
    };
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { error?: string; id?: string; checkoutUrl?: string };
      if (!response.ok || !result.id) {
        setError(result.error ?? "Unable to place your order.");
        return;
      }
      window.localStorage.removeItem("souk-cart");
      if (paymentMethod !== "COD") {
        if (!result.checkoutUrl) {
          setError("Unable to open the payment page. Please try again.");
          return;
        }
        window.location.assign(result.checkoutUrl);
        return;
      }
      router.push(`/${locale}/account/orders/${result.id}`);
      router.refresh();
    } catch {
      setError(ar ? "تعذر الاتصال. حاول مرة أخرى." : fr ? "Connexion impossible. Réessayez." : "Could not connect. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="checkout-layout">
      <form className="checkout-form" onSubmit={submit}>
        <div className="checkout-section-title">
          <span className="eyebrow">{ar ? "تفاصيل التوصيل" : fr ? "Livraison" : "Delivery details"}</span>
          <h2>{ar ? "عنوان الشحن" : fr ? "Adresse de livraison" : "Shipping address"}</h2>
        </div>
        <div className="checkout-fields">
          <label>{ar ? "الاسم الكامل" : fr ? "Nom complet" : "Full name"}<input name="shippingName" required maxLength={100} defaultValue={initialAddress?.fullName ?? ""} /></label>
          <label>{ar ? "رقم الهاتف" : fr ? "Téléphone" : "Phone number"}<input name="shippingPhone" type="tel" required maxLength={32} defaultValue={initialAddress?.phone ?? ""} /></label>
          <label className="field-full">{ar ? "العنوان" : fr ? "Adresse" : "Address"}<input name="addressLine1" required maxLength={200} defaultValue={initialAddress?.addressLine1 ?? ""} /></label>
          <label className="field-full">{ar ? "تفاصيل إضافية (اختياري)" : fr ? "Complément d'adresse (facultatif)" : "Apartment, suite, etc. (optional)"}<input name="addressLine2" maxLength={200} defaultValue={initialAddress?.addressLine2 ?? ""} /></label>
          <label>{ar ? "المدينة" : fr ? "Ville" : "City"}<input name="city" required maxLength={100} value={city} onChange={(event) => setCity(event.target.value)} /></label>
          <label>{ar ? "المحافظة" : fr ? "Gouvernorat" : "Governorate"}<input name="governorate" required maxLength={100} value={governorate} onChange={(event) => setGovernorate(event.target.value)} /></label>
          <label>{ar ? "الرمز البريدي (اختياري)" : fr ? "Code postal (facultatif)" : "Postal code (optional)"}<input name="postalCode" maxLength={20} defaultValue={initialAddress?.postalCode ?? ""} /></label>
          <label className="field-full">{ar ? "ملاحظة للمتجر (اختياري)" : fr ? "Note pour la boutique (facultatif)" : "Note for the store (optional)"}<textarea name="customerNote" rows={3} maxLength={500} /></label>
        </div>
        <div className="checkout-adjustments">
          <button type="button" className="text-button" onClick={() => void refreshQuote("", appliedCoupon)} disabled={loading}>{ar ? "تحديث تكلفة الشحن" : fr ? "Actualiser la livraison" : "Update shipping estimate"}</button>
          <label>{ar ? "كود الخصم" : fr ? "Code promo" : "Discount code"}<div className="coupon-input"><input value={couponCode} onChange={(event) => setCouponCode(event.target.value.toUpperCase())} maxLength={40} /><button type="button" className="text-button" onClick={() => void refreshQuote(shippingRateId, couponCode)} disabled={loading}>{ar ? "تطبيق" : fr ? "Appliquer" : "Apply"}</button></div></label>
          {shippingOptions.length > 0 && <label>{ar ? "شركة الشحن" : fr ? "Transporteur" : "Shipping option"}<select value={shippingRateId} onChange={(event) => { setShippingRateId(event.target.value); void refreshQuote(event.target.value, appliedCoupon); }}>{shippingOptions.map((option) => <option value={option.id} key={option.id}>{option.carrierName ?? (ar ? "الشحن القياسي" : fr ? "Livraison standard" : "Standard shipping")} · {formattedPrice(Number(option.price))}</option>)}</select></label>}
        </div>
        <div className="payment-choice">
          <span className="eyebrow">{ar ? "طريقة الدفع" : fr ? "Paiement" : "Payment method"}</span>
          {paymentMethods.includes("COD") && (
            <label className={`payment-option${paymentMethod === "COD" ? " selected" : ""}`}>
              <input type="radio" name="paymentMethod" value="COD" checked={paymentMethod === "COD"} onChange={() => setPaymentMethod("COD")} />
              <span className="payment-icon">◉</span>
              <strong>{ar ? "الدفع عند الاستلام" : fr ? "Paiement à la livraison" : "Cash on delivery"}</strong>
              <span className="payment-tag">{ar ? "متاح" : fr ? "Disponible" : "Available"}</span>
              <p>{ar ? "ادفع نقدًا عند استلام طلبك." : fr ? "Réglez à la réception de votre commande." : "Pay when your order arrives."}</p>
            </label>
          )}
          {paymentMethods.includes("PAYMOB") && (
            <label className={`payment-option${paymentMethod === "PAYMOB" ? " selected" : ""}`}>
              <input type="radio" name="paymentMethod" value="PAYMOB" checked={paymentMethod === "PAYMOB"} onChange={() => setPaymentMethod("PAYMOB")} />
              <span className="payment-icon">P</span>
              <strong>{ar ? "الدفع عبر Paymob" : fr ? "Paiement avec Paymob" : "Pay with Paymob"}</strong>
              <span className="payment-tag">{ar ? "متاح" : fr ? "Disponible" : "Available"}</span>
              <p>{ar ? "أكمل الدفع بأمان عبر بوابة Paymob." : fr ? "Finalisez votre paiement sur Paymob." : "Complete payment securely on Paymob."}</p>
            </label>
          )}
          {paymentMethods.includes("STRIPE") && (
            <label className={`payment-option${paymentMethod === "STRIPE" ? " selected" : ""}`}>
              <input type="radio" name="paymentMethod" value="STRIPE" checked={paymentMethod === "STRIPE"} onChange={() => setPaymentMethod("STRIPE")} />
              <span className="payment-icon">S</span>
              <strong>{ar ? "الدفع عبر Stripe" : fr ? "Paiement avec Stripe" : "Pay with Stripe"}</strong>
              <span className="payment-tag">{ar ? "متاح" : fr ? "Disponible" : "Available"}</span>
              <p>{ar ? "أكمل الدفع بأمان عبر Stripe." : fr ? "Finalisez votre paiement sur Stripe." : "Complete payment securely on Stripe."}</p>
            </label>
          )}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button button-dark button-wide" type="submit" disabled={pending || loading || quote.length === 0}>
          {pending ? "…" : paymentMethod === "PAYMOB"
            ? ar ? "المتابعة إلى Paymob" : fr ? "Continuer avec Paymob" : "Continue to Paymob"
            : paymentMethod === "STRIPE"
              ? ar ? "المتابعة إلى Stripe" : fr ? "Continuer avec Stripe" : "Continue to Stripe"
              : ar ? "تأكيد الطلب" : fr ? "Confirmer la commande" : "Place order"}
          <span>{formattedPrice(total)}</span>
        </button>
      </form>

      <aside className="checkout-summary">
        <h2>{ar ? "ملخص الطلب" : fr ? "Récapitulatif" : "Order summary"}</h2>
        {loading && <p className="muted">{ar ? "جارٍ تحميل السلة..." : fr ? "Chargement du panier..." : "Loading your bag..."}</p>}
        {!loading && quote.map((item) => (
          <div className="checkout-item" key={item.id}>
            {item.imageUrl ? <Image src={item.imageUrl} alt="" width={48} height={56} unoptimized /> : <div className="cart-thumb">✳</div>}
            <div><strong>{localizedProductName(item, locale)}</strong><small>{ar ? "الكمية" : fr ? "Qté" : "Qty"}: {item.quantity}</small></div>
            <span>{formattedPrice(Number(item.price) * item.quantity)}</span>
          </div>
        ))}
        <div className="cart-total"><span>{ar ? "الإجمالي" : fr ? "Total" : "Total"}</span><strong>{formattedPrice(total)}</strong></div>
        <div className="checkout-totals">
          <span>{ar ? "المنتجات" : fr ? "Articles" : "Items"}<b>{formattedPrice(subtotal)}</b></span>
          <span>{ar ? "الشحن" : fr ? "Livraison" : "Shipping"}<b>{shippingCost ? formattedPrice(shippingCost) : ar ? "مجاني" : fr ? "Offerte" : "Free"}</b></span>
          {discountAmount > 0 && <span>{ar ? "الخصم" : fr ? "Remise" : "Discount"}<b>−{formattedPrice(discountAmount)}</b></span>}
          {taxAmount > 0 && <span>{ar ? "الضريبة" : fr ? "Taxes" : "Tax"}<b>{formattedPrice(taxAmount)}</b></span>}
        </div>
        <p className="checkout-note">{appliedCoupon ? `${ar ? "تم تطبيق" : fr ? "Appliqué" : "Applied"} ${appliedCoupon}` : ar ? "تُحسب الضرائب والشحن حسب إعدادات المتجر." : fr ? "Taxes et livraison calculées selon la boutique." : "Shipping and tax follow store settings."}</p>
        <Link className="back-link" href={`/${locale}`}>← {ar ? "مواصلة التسوق" : fr ? "Continuer mes achats" : "Continue shopping"}</Link>
      </aside>
    </div>
  );
}

async function requestCheckoutQuote(input: {
  items: CartItem[];
  locale: Locale;
  governorate: string;
  city: string;
  shippingRateId?: string;
  couponCode?: string;
}): Promise<CheckoutQuote> {
  const response = await fetch("/api/orders/quote", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  const result = (await response.json()) as CheckoutQuote & { error?: string };
  if (!response.ok || !result.items || !result.currency) {
    throw new Error(result.error ?? "Unable to load current prices.");
  }
  return result;
}

function isCartLine(value: unknown): value is { id: string; quantity: number } {
  if (!value || typeof value !== "object") return false;
  const line = value as { id?: unknown; quantity?: unknown };
  return typeof line.id === "string" && typeof line.quantity === "number" &&
    Number.isInteger(line.quantity) && line.quantity > 0;
}
