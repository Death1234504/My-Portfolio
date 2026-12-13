import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { OrderStatus, PaymentMethod } from "@prisma/client";
import { getCustomerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isLocale, type Locale } from "@/lib/locales";
import { enabledPaymentMethods, settleOnlinePayment, startPaymobCheckout, startStripeCheckout } from "@/lib/payments";
import { isSameOriginRequest } from "@/lib/request-security";
import { calculateCheckout, CheckoutCalculationError } from "@/lib/checkout-calculations";

type CheckoutItem = { productId: string; quantity: number };

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const customer = await getCustomerSession();
  if (!customer) return NextResponse.json({ error: "Sign in to place an order." }, { status: 401 });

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
  const shippingName = readText(data.shippingName, 100);
  const shippingPhone = readText(data.shippingPhone, 32);
  const addressLine1 = readText(data.addressLine1, 200);
  const addressLine2 = readOptionalField(data.addressLine2, 200);
  const city = readText(data.city, 100);
  const governorate = readText(data.governorate, 100);
  const postalCode = readOptionalField(data.postalCode, 20);
  const customerNote = readOptionalField(data.customerNote, 500);
  if (!shippingName || !shippingPhone || !addressLine1 || !city || !governorate) {
    return NextResponse.json({ error: "Complete the required shipping address fields." }, { status: 400 });
  }
  if (!addressLine2.valid || !postalCode.valid || !customerNote.valid) {
    return NextResponse.json({ error: "One or more optional fields are invalid." }, { status: 400 });
  }
  const localeValue = typeof data.locale === "string" ? data.locale : "";
  if (!isLocale(localeValue)) {
    return NextResponse.json({ error: "Choose a supported language." }, { status: 400 });
  }
  const locale: Locale = localeValue;

  const paymentMethodValue = typeof data.paymentMethod === "string" ? data.paymentMethod : PaymentMethod.COD;
  if (!Object.values(PaymentMethod).includes(paymentMethodValue as PaymentMethod)) {
    return NextResponse.json({ error: "Choose a valid payment method." }, { status: 400 });
  }
  const paymentMethod = paymentMethodValue as PaymentMethod;
  if (!enabledPaymentMethods().includes(paymentMethod)) {
    return NextResponse.json({ error: "That payment method is not configured." }, { status: 409 });
  }

  const items = parseItems(data.items);
  if (!items) return NextResponse.json({ error: "Cart is empty or invalid." }, { status: 400 });
  const shippingRateId = typeof data.shippingRateId === "string" ? data.shippingRateId : undefined;
  const couponCode = typeof data.couponCode === "string" ? data.couponCode.trim() : undefined;
  const quotedTotal = typeof data.quotedTotal === "string" ? data.quotedTotal : "";
  if ((couponCode && couponCode.length > 40) || (shippingRateId && shippingRateId.length > 100)) {
    return NextResponse.json({ error: "Checkout details are too long." }, { status: 400 });
  }
  if (!/^\d+(?:\.\d{1,2})?$/.test(quotedTotal)) {
    return NextResponse.json({ error: "Refresh the checkout quote and try again." }, { status: 400 });
  }
  if (paymentMethod === PaymentMethod.COD) {
    const settings = await prisma.shopSettings.findUnique({ where: { id: "store" }, select: { codEnabled: true } });
    if (!settings?.codEnabled) {
      return NextResponse.json({ error: "Cash on delivery is not currently available." }, { status: 409 });
    }
  }
  const settings = await prisma.shopSettings.findUnique({
    where: { id: "store" },
    select: { currency: true },
  });
  if (!settings) return NextResponse.json({ error: "Store is not configured." }, { status: 409 });
  if (data.quotedCurrency !== settings.currency) {
    return NextResponse.json({ error: "The store currency changed. Refresh checkout and try again." }, { status: 409 });
  }

  const expectedPrices = parseExpectedPrices(data.quotedPrices);
  if (!expectedPrices || expectedPrices.size !== items.length || items.some((item) => !expectedPrices.has(item.productId))) {
    return NextResponse.json({ error: "Refresh the checkout quote and try again." }, { status: 400 });
  }
  const orderNumber = `S-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 6).toUpperCase()}`;
  try {
    const order = await prisma.$transaction(async (transaction) => {
      const calculation = await calculateCheckout(transaction, {
        customerId: customer.id,
        items,
        locale,
        governorate,
        city,
        shippingRateId,
        couponCode,
        lockCoupon: true,
      });
      if (calculation.settings.currency !== data.quotedCurrency) {
        throw new PriceChangedError();
      }
      if (calculation.total.toString() !== quotedTotal) {
        throw new PriceChangedError();
      }
      for (const item of items) {
        const product = calculation.productById.get(item.productId);
        if (!product || expectedPrices.get(item.productId) !== product.price.toString()) {
          throw new PriceChangedError();
        }
      }
      for (const item of items) {
        const product = calculation.productById.get(item.productId);
        if (!product) throw new CheckoutCalculationError("PRODUCT_UNAVAILABLE");
        const reserved = await transaction.product.updateMany({
          where: {
            id: product.id,
            active: true,
            stock: { gte: item.quantity },
          },
          data: { stock: { decrement: item.quantity } },
        });
        if (reserved.count !== 1) throw new CheckoutCalculationError("INSUFFICIENT_STOCK");
      }

      const createdOrder = await transaction.order.create({
        data: {
          orderNumber,
          customerId: customer.id,
          status: OrderStatus.PENDING,
          paymentMethod,
          paymentStatus: "PENDING",
          subtotal: calculation.subtotal,
          shippingCost: calculation.shippingCost,
          taxAmount: calculation.taxAmount,
          discountAmount: calculation.discountAmount,
          total: calculation.total,
          currency: settings.currency,
          couponId: calculation.couponId,
          shippingRateId: calculation.shippingRate?.id ?? null,
          shippingCarrierId: calculation.shippingRate?.carrierId ?? null,
          shippingName,
          shippingPhone,
          addressLine1,
          addressLine2: addressLine2.value,
          city,
          governorate,
          postalCode: postalCode.value,
          customerNote: customerNote.value,
          items: {
            create: items.map((item) => {
              const product = calculation.productById.get(item.productId);
              if (!product) throw new CheckoutCalculationError("PRODUCT_UNAVAILABLE");
              return {
                productId: product.id,
                productName:
                  locale === "ar" ? product.nameAr :
                  locale === "fr" ? product.nameFr :
                  product.nameEn,
                sku: product.sku,
                unitPrice: product.price,
                quantity: item.quantity,
              };
            }),
          },
        },
        select: {
          id: true,
          orderNumber: true,
          currency: true,
          shippingName: true,
          shippingPhone: true,
          addressLine1: true,
          addressLine2: true,
          city: true,
          governorate: true,
          postalCode: true,
          total: true,
          shippingCost: true,
          taxAmount: true,
          discountAmount: true,
          items: { select: { productName: true, unitPrice: true, quantity: true } },
          customer: { select: { email: true } },
        },
      });

      await transaction.orderStatusHistory.create({
        data: {
          orderId: createdOrder.id,
          fromStatus: null,
          toStatus: OrderStatus.PENDING,
          note: "Order placed",
        },
      });
      if (calculation.couponId) {
        await transaction.couponRedemption.create({
          data: {
            couponId: calculation.couponId,
            customerId: customer.id,
            orderId: createdOrder.id,
          },
        });
        await transaction.coupon.update({
          where: { id: calculation.couponId },
          data: { totalUses: { increment: 1 } },
        });
      }

      await transaction.customerAddress.updateMany({
        where: { customerId: customer.id, isDefault: true },
        data: { isDefault: false },
      });
      const savedAddress = await transaction.customerAddress.findFirst({
        where: {
          customerId: customer.id,
          fullName: shippingName,
          phone: shippingPhone,
          addressLine1,
          city,
          governorate,
          postalCode,
        },
        select: { id: true },
      });
      if (savedAddress) {
        await transaction.customerAddress.update({
          where: { id: savedAddress.id },
          data: { addressLine2: addressLine2.value, isDefault: true },
        });
      } else {
        await transaction.customerAddress.create({
          data: {
            customerId: customer.id,
            fullName: shippingName,
            phone: shippingPhone,
            addressLine1,
            addressLine2: addressLine2.value,
            city,
            governorate,
            postalCode: postalCode.value,
            isDefault: true,
          },
        });
      }
      return createdOrder;
    });

    if (paymentMethod === PaymentMethod.COD) {
      return NextResponse.json({ id: order.id, orderNumber: order.orderNumber }, { status: 201 });
    }

    try {
      const checkoutUrl = paymentMethod === PaymentMethod.PAYMOB
        ? await startPaymobCheckout(order, locale)
        : await startStripeCheckout(order, locale);
      return NextResponse.json({ id: order.id, orderNumber: order.orderNumber, checkoutUrl }, { status: 201 });
    } catch {
      await settleOnlinePayment(order.id, paymentMethod, false);
      return NextResponse.json({ error: "Unable to start payment. Please try another method." }, { status: 502 });
    }
  } catch (error) {
    if (error instanceof CheckoutCalculationError) {
      return NextResponse.json({ error: checkoutErrorMessage(error.code), code: error.code }, { status: 409 });
    }
    if (error instanceof PriceChangedError) {
      return NextResponse.json({ error: "A product price changed. Refresh checkout and review the total." }, { status: 409 });
    }
    throw error;
  }
}

function parseExpectedPrices(value: unknown): Map<string, string> | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 30) return null;
  const result = new Map<string, string>();
  for (const entry of value) {
    if (!entry || typeof entry !== "object") return null;
    const item = entry as Record<string, unknown>;
    if (
      typeof item.productId !== "string" ||
      typeof item.price !== "string" ||
      !/^\d+(?:\.\d{1,2})?$/.test(item.price) ||
      result.has(item.productId)
    ) return null;
    result.set(item.productId, item.price);
  }
  return result;
}

function parseItems(value: unknown): CheckoutItem[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 30) return null;
  const items: CheckoutItem[] = [];
  const seen = new Set<string>();
  for (const entry of value) {
    if (!entry || typeof entry !== "object") return null;
    const item = entry as Record<string, unknown>;
    if (
      typeof item.productId !== "string" ||
      item.productId.length > 100 ||
      !Number.isInteger(item.quantity) ||
      typeof item.quantity !== "number" ||
      item.quantity < 1 ||
      item.quantity > 99 ||
      seen.has(item.productId)
    ) {
      return null;
    }
    seen.add(item.productId);
    items.push({ productId: item.productId, quantity: item.quantity });
  }
  return items;
}

function readText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text && text.length <= maxLength ? text : null;
}

function readOptionalField(
  value: unknown,
  maxLength: number,
): { valid: boolean; value: string | null } {
  if (value === undefined || value === null || value === "") return { valid: true, value: null };
  const text = readText(value, maxLength);
  return { valid: text !== null, value: text };
}

class PriceChangedError extends Error {}

function checkoutErrorMessage(code: string): string {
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
