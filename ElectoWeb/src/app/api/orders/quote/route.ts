import { NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/request-security";
import { enabledPaymentMethods } from "@/lib/payments";
import { calculateCheckout, CheckoutCalculationError } from "@/lib/checkout-calculations";
import { isLocale } from "@/lib/locales";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const customer = await getCustomerSession();
  if (!customer) {
    return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Invalid JSON request." }, { status: 400 });
    }
    throw error;
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const data = body as Record<string, unknown>;
  const items = parseItems(data.items);
  if (!items) return NextResponse.json({ error: "Cart is empty or invalid." }, { status: 400 });
  const localeValue = typeof data.locale === "string" ? data.locale : "ar";
  if (!isLocale(localeValue)) return NextResponse.json({ error: "Choose a supported language." }, { status: 400 });
  const governorate = typeof data.governorate === "string" ? data.governorate.trim() : "";
  const city = typeof data.city === "string" ? data.city.trim() : "";
  const shippingRateId = typeof data.shippingRateId === "string" ? data.shippingRateId : undefined;
  const couponCode = typeof data.couponCode === "string" ? data.couponCode.trim() : undefined;
  if (
    governorate.length > 100 ||
    city.length > 100 ||
    (shippingRateId && shippingRateId.length > 100) ||
    (couponCode && couponCode.length > 40)
  ) {
    return NextResponse.json({ error: "Checkout details are too long." }, { status: 400 });
  }

  try {
    const calculation = await prisma.$transaction((transaction) =>
      calculateCheckout(transaction, {
        customerId: customer.id,
        items,
        locale: localeValue,
        governorate,
        city,
        shippingRateId,
        couponCode,
      }),
    );
    return NextResponse.json({
      items: items.map((item) => {
        const product = calculation.productById.get(item.productId);
        if (!product) return null;
        return {
          id: product.id,
          nameAr: product.nameAr,
          nameEn: product.nameEn,
          nameFr: product.nameFr,
          price: product.price.toString(),
          stock: product.stock,
          imageUrl: product.imageUrl,
          quantity: item.quantity,
        };
      }),
      currency: calculation.settings.currency,
      subtotal: calculation.subtotal.toString(),
      shippingCost: calculation.shippingCost.toString(),
      taxAmount: calculation.taxAmount.toString(),
      discountAmount: calculation.discountAmount.toString(),
      total: calculation.total.toString(),
      coupon: calculation.appliedCoupon,
      shippingRateId: calculation.shippingRate?.id ?? null,
      shippingOptions: calculation.availableRates.map((rate) => ({
        id: rate.id,
        price: rate.price.toString(),
        carrierName: rate.carrier?.name ?? null,
      })),
      paymentMethods: enabledPaymentMethods().filter(
        (method) => method !== "COD" || calculation.settings.codEnabled,
      ),
    });
  } catch (error) {
    if (error instanceof CheckoutCalculationError) {
      const status = error.code === "PRODUCT_UNAVAILABLE" || error.code === "INSUFFICIENT_STOCK" ? 409 : 400;
      return NextResponse.json({ error: errorMessage(error.code), code: error.code }, { status });
    }
    throw error;
  }
}

function errorMessage(code: string): string {
  const messages: Record<string, string> = {
    PRODUCT_UNAVAILABLE: "One or more products are no longer available.",
    INSUFFICIENT_STOCK: "The requested quantity is no longer available.",
    COUPON_INVALID: "This coupon is not valid for this order.",
    COUPON_LIMIT_REACHED: "This coupon has reached its usage limit for your account.",
    COUPON_NOT_APPLICABLE: "This coupon does not apply to the items in your cart.",
    SHIPPING_RATE_UNAVAILABLE: "That shipping option is no longer available.",
  };
  return messages[code] ?? "Unable to calculate checkout.";
}

function parseItems(value: unknown): { productId: string; quantity: number }[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 30) return null;
  const items: { productId: string; quantity: number }[] = [];
  const seen = new Set<string>();
  for (const entry of value) {
    if (!entry || typeof entry !== "object") return null;
    const item = entry as Record<string, unknown>;
    if (
      typeof item.productId !== "string" ||
      item.productId.length > 100 ||
      typeof item.quantity !== "number" ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 99 ||
      seen.has(item.productId)
    ) return null;
    seen.add(item.productId);
    items.push({ productId: item.productId, quantity: item.quantity });
  }
  return items;
}
