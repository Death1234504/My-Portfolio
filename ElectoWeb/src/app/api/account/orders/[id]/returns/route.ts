import { NextResponse } from "next/server";
import { OrderStatus, ReturnStatus } from "@prisma/client";
import { getCustomerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/request-security";

type RequestedItem = { orderItemId: string; quantity: number };

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const customer = await getCustomerSession();
  if (!customer) return NextResponse.json({ error: "Sign in to request a return." }, { status: 401 });
  const { id } = await params;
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
  const reason = typeof data.reason === "string" ? data.reason.trim() : "";
  const note = typeof data.customerNote === "string" ? data.customerNote.trim() : "";
  const items = parseItems(data.items);
  if (!reason || reason.length > 200 || note.length > 1000 || !items) {
    return NextResponse.json({ error: "Choose items and provide a valid return reason." }, { status: 400 });
  }

  try {
    const result = await prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`SELECT "id" FROM "Order" WHERE "id" = ${id} AND "customerId" = ${customer.id} FOR UPDATE`;
      const order = await transaction.order.findFirst({
        where: { id, customerId: customer.id },
        select: {
          id: true,
          status: true,
          items: { select: { id: true, quantity: true } },
          returns: {
            where: { status: { not: ReturnStatus.REJECTED } },
            select: { items: { select: { orderItemId: true, quantity: true } } },
          },
        },
      });
      if (!order) throw new ReturnOrderNotFoundError();
      if (order.status !== OrderStatus.DELIVERED) throw new ReturnOrderUnavailableError();

      const purchased = new Map(order.items.map((item) => [item.id, item.quantity]));
      const alreadyReturned = new Map<string, number>();
      for (const existing of order.returns) {
        for (const item of existing.items) {
          alreadyReturned.set(item.orderItemId, (alreadyReturned.get(item.orderItemId) ?? 0) + item.quantity);
        }
      }
      for (const item of items) {
        const quantity = purchased.get(item.orderItemId);
        if (
          quantity === undefined ||
          item.quantity + (alreadyReturned.get(item.orderItemId) ?? 0) > quantity
        ) {
          throw new InvalidReturnItemsError();
        }
      }
      return transaction.returnRequest.create({
        data: {
          orderId: order.id,
          customerId: customer.id,
          reason,
          customerNote: note || null,
          items: { create: items },
        },
        select: { id: true },
      });
    });
    return NextResponse.json({ id: result.id }, { status: 201 });
  } catch (error) {
    if (error instanceof ReturnOrderNotFoundError) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    if (error instanceof ReturnOrderUnavailableError) {
      return NextResponse.json({ error: "Returns can only be requested for delivered orders." }, { status: 409 });
    }
    if (error instanceof InvalidReturnItemsError) {
      return NextResponse.json({ error: "Return quantities exceed the items available for return." }, { status: 400 });
    }
    throw error;
  }
}

function parseItems(value: unknown): RequestedItem[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 30) return null;
  const items: RequestedItem[] = [];
  const seen = new Set<string>();
  for (const entry of value) {
    if (!entry || typeof entry !== "object") return null;
    const item = entry as Record<string, unknown>;
    if (
      typeof item.orderItemId !== "string" ||
      item.orderItemId.length > 100 ||
      typeof item.quantity !== "number" ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 99 ||
      seen.has(item.orderItemId)
    ) return null;
    seen.add(item.orderItemId);
    items.push({ orderItemId: item.orderItemId, quantity: item.quantity });
  }
  return items;
}

class ReturnOrderNotFoundError extends Error {}
class ReturnOrderUnavailableError extends Error {}
class InvalidReturnItemsError extends Error {}
