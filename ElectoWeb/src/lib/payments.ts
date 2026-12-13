import { createHmac, timingSafeEqual } from "node:crypto";
import { PaymentMethod, PaymentStatus, Prisma, OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import type { Locale } from "@/lib/locales";

type PaymentOrder = {
  id: string;
  orderNumber: string;
  total: Prisma.Decimal;
  currency: string;
  shippingName: string;
  shippingPhone: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  governorate: string;
  postalCode: string | null;
  customer: { email: string };
  items: { productName: string; unitPrice: Prisma.Decimal; quantity: number }[];
};

function appUrl(): URL | null {
  const value = process.env.APP_URL?.trim();
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return new URL(url.origin);
  } catch {
    return null;
  }
}

function paymobIntegrationIds(): number[] {
  return (process.env.PAYMOB_INTEGRATION_ID ?? "")
    .split(",")
    .map((value) => Number(value.trim()))
    .filter((value) => Number.isSafeInteger(value) && value > 0);
}

export function toMinorUnits(amount: Prisma.Decimal, currency: string): number {
  const code = currency.toUpperCase();
  const zeroDecimal = new Set(["BIF", "CLP", "DJF", "GNF", "ISK", "JPY", "KMF", "KRW", "MGA", "PYG", "RWF", "UGX", "VND", "VUV", "XAF", "XOF", "XPF"]);
  const threeDecimal = new Set(["BHD", "JOD", "KWD", "OMR", "TND"]);
  const scale = zeroDecimal.has(code) ? 1 : threeDecimal.has(code) ? 1000 : 100;
  return amount.mul(scale).toDecimalPlaces(0).toNumber();
}

export function enabledPaymentMethods(): PaymentMethod[] {
  const methods = [PaymentMethod.COD];
  const origin = appUrl();
  if (!origin) return methods;

  if (
    process.env.STRIPE_SECRET_KEY?.trim() &&
    process.env.STRIPE_WEBHOOK_SECRET?.trim()
  ) {
    methods.push(PaymentMethod.STRIPE);
  }
  if (
    origin.protocol === "https:" &&
    process.env.PAYMOB_SECRET_KEY?.trim() &&
    process.env.PAYMOB_PUBLIC_KEY?.trim() &&
    process.env.PAYMOB_HMAC_SECRET?.trim() &&
    paymobIntegrationIds().length > 0
  ) {
    methods.push(PaymentMethod.PAYMOB);
  }
  return methods;
}

export async function startPaymobCheckout(order: PaymentOrder, locale: Locale): Promise<string> {
  const origin = appUrl();
  const secretKey = process.env.PAYMOB_SECRET_KEY?.trim();
  const publicKey = process.env.PAYMOB_PUBLIC_KEY?.trim();
  const integrationIds = paymobIntegrationIds();
  if (!origin || origin.protocol !== "https:" || !secretKey || !publicKey || !integrationIds.length) {
    throw new Error("Paymob is not configured.");
  }

  const baseUrl = (process.env.PAYMOB_BASE_URL?.trim() || "https://accept.paymob.com").replace(/\/$/, "");
  const amountCents = toMinorUnits(order.total, order.currency);
  const [firstName, ...lastNameParts] = order.shippingName.split(/\s+/);
  const intentionResponse = await fetch(`${baseUrl}/v1/intention/`, {
    method: "POST",
    headers: {
      Authorization: `Token ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amountCents,
      currency: order.currency.toUpperCase(),
      payment_methods: integrationIds,
      items: [{
        name: `Order ${order.orderNumber}`,
        amount: amountCents,
        description: `Subtotal, shipping, tax and discounts for ${order.orderNumber}`,
        quantity: 1,
      }],
      customer: {
        first_name: firstName || order.shippingName,
        last_name: lastNameParts.join(" ") || firstName || order.shippingName,
        email: order.customer.email,
      },
      billing_data: {
        first_name: firstName || order.shippingName,
        last_name: lastNameParts.join(" ") || firstName || order.shippingName,
        email: order.customer.email,
        phone_number: order.shippingPhone,
        street: order.addressLine1,
        building: "NA",
        floor: "NA",
        apartment: order.addressLine2 || "NA",
        city: order.city,
        state: order.governorate,
        country: "EG",
        postal_code: order.postalCode || "NA",
      },
      special_reference: order.id,
      notification_url: new URL("/api/payments/paymob/webhook", origin).toString(),
      redirection_url: new URL(`/${locale}/account/orders/${order.id}`, origin).toString(),
      extras: { order_id: order.id },
    }),
  });

  if (!intentionResponse.ok) throw new Error("Unable to start Paymob checkout.");
  const intention = (await intentionResponse.json()) as { intention_order_id?: unknown; client_secret?: unknown };
  if (typeof intention.client_secret !== "string" || !intention.client_secret) {
    throw new Error("Paymob did not return a checkout session.");
  }
  const externalOrderId = intention.intention_order_id;
  if (typeof externalOrderId !== "string" && typeof externalOrderId !== "number") {
    throw new Error("Paymob did not return a payment reference.");
  }
  await prisma.order.update({
    where: { id: order.id },
    data: { paymentReference: String(externalOrderId) },
  });

  const checkoutUrl = new URL("/unifiedcheckout/", baseUrl);
  checkoutUrl.searchParams.set("publicKey", publicKey);
  checkoutUrl.searchParams.set("clientSecret", intention.client_secret);
  return checkoutUrl.toString();
}

export async function startStripeCheckout(order: PaymentOrder, locale: Locale): Promise<string> {
  const origin = appUrl();
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!origin || !secretKey) throw new Error("Stripe is not configured.");

  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("client_reference_id", order.id);
  form.set("customer_email", order.customer.email);
  form.set("success_url", new URL(`/${locale}/account/orders/${order.id}?payment=success&session_id={CHECKOUT_SESSION_ID}`, origin).toString());
  form.set("cancel_url", new URL(`/${locale}/account/orders/${order.id}?payment=cancelled`, origin).toString());
  form.set("metadata[orderId]", order.id);
  form.set("line_items[0][price_data][currency]", order.currency.toLowerCase());
  form.set("line_items[0][price_data][unit_amount]", String(toMinorUnits(order.total, order.currency)));
  form.set("line_items[0][price_data][product_data][name]", `Order ${order.orderNumber}`);
  form.set("line_items[0][price_data][product_data][description]", "Store order total");
  form.set("line_items[0][quantity]", "1");

  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Idempotency-Key": `souk-order-${order.id}`,
    },
    body: form,
  });
  if (!response.ok) throw new Error("Unable to start Stripe checkout.");
  const session = (await response.json()) as { id?: unknown; url?: unknown };
  if (typeof session.id !== "string" || typeof session.url !== "string") {
    throw new Error("Stripe did not return a checkout session.");
  }
  await prisma.order.update({
    where: { id: order.id },
    data: { paymentReference: session.id },
  });
  return session.url;
}

export function verifyPaymobHmac(value: unknown, signature: string): boolean {
  const secret = process.env.PAYMOB_HMAC_SECRET?.trim();
  if (!secret || !value || typeof value !== "object" || !/^[a-f\d]{128}$/i.test(signature)) return false;
  const transaction = value as Record<string, unknown>;
  const nested = (path: string) => path.split(".").reduce<unknown>((current, key) => {
    return current && typeof current === "object" ? (current as Record<string, unknown>)[key] : undefined;
  }, transaction);
  const fields = [
    "amount_cents", "created_at", "currency", "error_occured", "has_parent_transaction",
    "id", "integration_id", "is_3d_secure", "is_auth", "is_capture", "is_refunded",
    "is_standalone_payment", "is_voided", "order.id", "owner", "pending",
    "source_data.pan", "source_data.sub_type", "source_data.type", "success",
  ];
  const message = fields.map((field) => String(nested(field) ?? "")).join("");
  const expected = createHmac("sha512", secret).update(message).digest();
  const received = Buffer.from(signature, "hex");
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export function verifyStripeSignature(rawBody: string, signatureHeader: string | null): boolean {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret || !signatureHeader) return false;
  const parts = signatureHeader.split(",").map((part) => part.split("=", 2));
  const timestamp = parts.find(([key]) => key === "t")?.[1];
  const signatures = parts.filter(([key]) => key === "v1").map(([, value]) => value);
  if (!timestamp || !/^\d+$/.test(timestamp) || signatures.length === 0) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest();
  return signatures.some((signature) => {
    if (!/^[a-f\d]{64}$/i.test(signature)) return false;
    const received = Buffer.from(signature, "hex");
    return expected.length === received.length && timingSafeEqual(expected, received);
  });
}

export async function settleOnlinePayment(
  orderId: string,
  paymentMethod: PaymentMethod,
  paid: boolean,
): Promise<void> {
  await prisma.$transaction(async (transaction) => {
    const order = await transaction.order.findUnique({
      where: { id: orderId },
      select: { status: true, paymentStatus: true, paymentMethod: true, items: true, couponId: true },
    });
    if (
      !order || order.status !== OrderStatus.PENDING ||
      order.paymentStatus !== PaymentStatus.PENDING || order.paymentMethod !== paymentMethod
    ) return;

    const updated = await transaction.order.updateMany({
      where: { id: orderId, status: OrderStatus.PENDING, paymentStatus: PaymentStatus.PENDING, paymentMethod },
      data: paid
        ? { status: OrderStatus.PAID, paymentStatus: PaymentStatus.PAID }
        : { status: OrderStatus.CANCELLED, paymentStatus: PaymentStatus.FAILED },
    });
    if (updated.count !== 1) return;
    await transaction.orderStatusHistory.create({
      data: {
        orderId,
        fromStatus: OrderStatus.PENDING,
        toStatus: paid ? OrderStatus.PAID : OrderStatus.CANCELLED,
        note: paid ? "Payment confirmed" : "Payment failed",
      },
    });
    if (paid) return;
    for (const item of order.items) {
      if (!item.productId) continue;
      await transaction.product.updateMany({
        where: { id: item.productId },
        data: { stock: { increment: item.quantity } },
      });
    }
    if (order.couponId) {
      await transaction.couponRedemption.deleteMany({ where: { orderId } });
      await transaction.coupon.updateMany({
        where: { id: order.couponId, totalUses: { gt: 0 } },
        data: { totalUses: { decrement: 1 } },
      });
    }
  });
}
