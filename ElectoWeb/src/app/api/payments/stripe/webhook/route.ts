import { PaymentMethod } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { settleOnlinePayment, toMinorUnits, verifyStripeSignature } from "@/lib/payments";

export async function POST(request: Request) {
  const rawBody = await request.text();
  if (!verifyStripeSignature(rawBody, request.headers.get("stripe-signature"))) {
    return NextResponse.json({ error: "Invalid callback signature." }, { status: 400 });
  }

  let event: unknown;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid callback." }, { status: 400 });
  }
  if (!event || typeof event !== "object") {
    return NextResponse.json({ error: "Invalid callback." }, { status: 400 });
  }
  const eventData = event as Record<string, unknown>;
  const eventType = eventData.type;
  const data = eventData.data && typeof eventData.data === "object"
    ? eventData.data as Record<string, unknown>
    : null;
  const session = data?.object && typeof data.object === "object"
    ? data.object as Record<string, unknown>
    : null;
  if (!session || typeof eventType !== "string") {
    return NextResponse.json({ error: "Invalid callback." }, { status: 400 });
  }

  let paid: boolean;
  if (eventType === "checkout.session.completed") {
    if (session.payment_status !== "paid") return NextResponse.json({ received: true });
    paid = true;
  } else if (eventType === "checkout.session.async_payment_succeeded") {
    paid = true;
  } else if (
    eventType === "checkout.session.async_payment_failed" ||
    eventType === "checkout.session.expired"
  ) {
    paid = false;
  } else {
    return NextResponse.json({ received: true });
  }

  const metadata = session.metadata && typeof session.metadata === "object"
    ? session.metadata as Record<string, unknown>
    : null;
  const orderId = typeof metadata?.orderId === "string"
    ? metadata.orderId
    : typeof session.client_reference_id === "string" ? session.client_reference_id : null;
  if (!orderId) return NextResponse.json({ error: "Order reference is missing." }, { status: 400 });

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, paymentMethod: true, currency: true, total: true },
  });
  if (!order || order.paymentMethod !== PaymentMethod.STRIPE) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  const amount = session.amount_total;
  const currency = session.currency;
  if (
    typeof amount !== "number" || amount !== toMinorUnits(order.total, order.currency) ||
    typeof currency !== "string" || currency.toUpperCase() !== order.currency.toUpperCase()
  ) {
    return NextResponse.json({ error: "Payment amount does not match the order." }, { status: 400 });
  }

  await settleOnlinePayment(order.id, PaymentMethod.STRIPE, paid);
  return NextResponse.json({ received: true });
}
