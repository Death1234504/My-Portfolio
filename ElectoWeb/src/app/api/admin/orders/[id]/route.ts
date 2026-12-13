import { NextResponse } from "next/server";
import { OrderStatus, PaymentStatus, Prisma } from "@prisma/client";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/request-security";
import { hasAdminPermission } from "@/lib/admin-permissions";

const transitions: Record<OrderStatus, OrderStatus[]> = {
  PENDING: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
  PAID: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
  PROCESSING: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  SHIPPED: [OrderStatus.DELIVERED],
  DELIVERED: [],
  CANCELLED: [],
};

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!hasAdminPermission(admin, "orders.manage")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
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
  if (body && typeof body === "object" && "internalNote" in body) {
    const data = body as Record<string, unknown>;
    const note = typeof data.internalNote === "string" ? data.internalNote.trim() : "";
    if (!note || note.length > 2000) {
      return NextResponse.json({ error: "Enter an internal note of 1–2,000 characters." }, { status: 400 });
    }
    try {
      await prisma.$transaction(async (transaction) => {
        const order = await transaction.order.findUnique({ where: { id }, select: { id: true } });
        if (!order) throw new OrderNotFoundError();
        await transaction.orderInternalNote.create({
          data: { orderId: id, actorAdminId: admin.id, body: note },
        });
        await transaction.auditLog.create({
          data: {
            actorAdminId: admin.id,
            actorEmail: admin.email,
            action: "order.internal_note_added",
            entityType: "Order",
            entityId: id,
            details: { noteLength: note.length },
          },
        });
      });
      return NextResponse.json({ ok: true }, { status: 201 });
    } catch (error) {
      if (error instanceof OrderNotFoundError) {
        return NextResponse.json({ error: "Order not found." }, { status: 404 });
      }
      throw error;
    }
  }
  if (body && typeof body === "object" && "trackingNumber" in body) {
    const data = body as Record<string, unknown>;
    const trackingNumber = typeof data.trackingNumber === "string" ? data.trackingNumber.trim() : null;
    const shippingCarrierId = data.shippingCarrierId === null || data.shippingCarrierId === ""
      ? null
      : typeof data.shippingCarrierId === "string" && data.shippingCarrierId.length <= 100
        ? data.shippingCarrierId
        : undefined;
    if (trackingNumber === null || trackingNumber.length > 100 || shippingCarrierId === undefined) {
      return NextResponse.json({ error: "Enter a valid tracking number and carrier." }, { status: 400 });
    }
    try {
      await prisma.$transaction(async (transaction) => {
        const order = await transaction.order.findUnique({
          where: { id },
          select: { id: true, shippingCarrierId: true },
        });
        if (!order) throw new OrderNotFoundError();
        if (shippingCarrierId) {
          const carrier = await transaction.shippingCarrier.findUnique({
            where: { id: shippingCarrierId },
            select: { active: true },
          });
          if (!carrier || (!carrier.active && order.shippingCarrierId !== shippingCarrierId)) {
            throw new InvalidCarrierError();
          }
        }
        await transaction.order.update({
          where: { id },
          data: { trackingNumber: trackingNumber || null, shippingCarrierId },
        });
        await transaction.auditLog.create({
          data: {
            actorAdminId: admin.id,
            actorEmail: admin.email,
            action: "order.tracking_updated",
            entityType: "Order",
            entityId: id,
            details: { trackingNumber, shippingCarrierId },
          },
        });
      });
      return NextResponse.json({ ok: true });
    } catch (error) {
      if (error instanceof OrderNotFoundError) {
        return NextResponse.json({ error: "Order not found." }, { status: 404 });
      }
      if (error instanceof InvalidCarrierError) {
        return NextResponse.json({ error: "Choose an active carrier." }, { status: 400 });
      }
      throw error;
    }
  }
  const statusValue =
    body && typeof body === "object" && "status" in body && typeof body.status === "string"
      ? body.status
      : "";
  if (!Object.values(OrderStatus).includes(statusValue as OrderStatus)) {
    return NextResponse.json({ error: "Choose a valid order status." }, { status: 400 });
  }
  const nextStatus = statusValue as OrderStatus;

  try {
    await prisma.$transaction(async (transaction) => {
      const order = await transaction.order.findUnique({
        where: { id },
        select: { id: true, status: true, paymentMethod: true, paymentStatus: true, couponId: true, items: true },
      });
      if (!order) throw new OrderNotFoundError();
      if (!transitions[order.status].includes(nextStatus)) throw new InvalidTransitionError();
      if (
        nextStatus === OrderStatus.CANCELLED &&
        order.paymentMethod !== "COD" &&
        order.paymentStatus !== PaymentStatus.FAILED
      ) {
        throw new OnlineCancellationError();
      }

      const updated = await transaction.order.updateMany({
        where: { id, status: order.status },
        data: {
          status: nextStatus,
          ...(nextStatus === OrderStatus.SHIPPED ? { shippedAt: new Date() } : {}),
          ...(nextStatus === OrderStatus.DELIVERED ? { deliveredAt: new Date() } : {}),
          ...(nextStatus === OrderStatus.CANCELLED && order.paymentStatus === PaymentStatus.PENDING &&
            order.paymentMethod !== "COD" ? { paymentStatus: PaymentStatus.FAILED } : {}),
          ...(nextStatus === OrderStatus.DELIVERED && order.paymentMethod === "COD"
            ? { paymentStatus: PaymentStatus.PAID }
            : {}),
        },
      });
      if (updated.count !== 1) throw new InvalidTransitionError();

      if (nextStatus === OrderStatus.CANCELLED) {
        for (const item of order.items) {
          if (!item.productId) continue;
          await transaction.product.updateMany({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
        if (order.couponId) {
          await transaction.couponRedemption.deleteMany({ where: { orderId: id } });
          await transaction.coupon.updateMany({
            where: { id: order.couponId, totalUses: { gt: 0 } },
            data: { totalUses: { decrement: 1 } },
          });
        }
      }
      await transaction.orderStatusHistory.create({
        data: {
          orderId: id,
          actorAdminId: admin.id,
          fromStatus: order.status,
          toStatus: nextStatus,
          note: "Status changed in admin",
        },
      });
      await transaction.auditLog.create({
        data: {
          actorAdminId: admin.id,
          actorEmail: admin.email,
          action: "order.status_changed",
          entityType: "Order",
          entityId: id,
          details: { fromStatus: order.status, toStatus: nextStatus },
        },
      });
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof OrderNotFoundError) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    if (error instanceof InvalidTransitionError) {
      return NextResponse.json({ error: "That status change is not allowed." }, { status: 409 });
    }
    if (error instanceof OnlineCancellationError) {
      return NextResponse.json(
        { error: "An online order cannot be cancelled here while payment or refund is unresolved." },
        { status: 409 },
      );
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    throw error;
  }
}

class OrderNotFoundError extends Error {}
class InvalidTransitionError extends Error {}
class InvalidCarrierError extends Error {}
class OnlineCancellationError extends Error {}
