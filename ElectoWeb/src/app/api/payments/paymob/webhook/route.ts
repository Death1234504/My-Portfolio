import { PaymentMethod } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { settleOnlinePayment, toMinorUnits, verifyPaymobHmac } from "@/lib/payments";

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid callback." }, { status: 400 });
  }
  if (!payload || typeof payload !== "object") {
    return NextResponse.json({ error: "Invalid callback." }, { status: 400 });
  }

  const callback = payload as Record<string, unknown>;
  if (callback.type !== "TRANSACTION" || !callback.obj || typeof callback.obj !== "object") {
    return NextResponse.json({ received: true });
  }
  const transaction = callback.obj as Record<string, unknown>;
  const signature = typeof callback.hmac === "string"
    ? callback.hmac
    : new URL(request.url).searchParams.get("hmac") ?? "";
  if (!verifyPaymobHmac(transaction, signature)) {
    return NextResponse.json({ error: "Invalid callback signature." }, { status: 400 });
  }

  const orderData = transaction.order && typeof transaction.order === "object"
    ? transaction.order as Record<string, unknown>
    : null;
  const reference = orderData?.id;
  const integrationId = transaction.integration_id;
  const expectedIntegrations = (process.env.PAYMOB_INTEGRATION_ID ?? "")
    .split(",").map((value) => Number(value.trim())).filter(Number.isSafeInteger);
  if (
    (typeof reference !== "string" && typeof reference !== "number") ||
    typeof integrationId !== "number" || !expectedIntegrations.includes(integrationId)
  ) {
    return NextResponse.json({ error: "Invalid payment reference." }, { status: 400 });
  }

  const order = await prisma.order.findUnique({
    where: { paymentReference: String(reference) },
    select: { id: true, paymentMethod: true, currency: true, total: true },
  });
  if (!order || order.paymentMethod !== PaymentMethod.PAYMOB) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  const currency = transaction.currency;
  const amount = transaction.amount_cents;
  if (
    typeof currency !== "string" || currency.toUpperCase() !== order.currency.toUpperCase() ||
    typeof amount !== "number" || amount !== toMinorUnits(order.total, order.currency)
  ) {
    return NextResponse.json({ error: "Payment amount does not match the order." }, { status: 400 });
  }

  if (transaction.pending === true) return NextResponse.json({ received: true });
  await settleOnlinePayment(order.id, PaymentMethod.PAYMOB, transaction.success === true && transaction.error_occured !== true);
  return NextResponse.json({ received: true });
}
