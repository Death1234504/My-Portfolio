import { NextResponse } from "next/server";
import { ReturnStatus } from "@prisma/client";
import { getAdminSession } from "@/lib/auth";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { prisma } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/request-security";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!hasAdminPermission(admin, "returns.manage")) {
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
  const statusValue = body && typeof body === "object" && "status" in body ? body.status : null;
  if (
    statusValue !== ReturnStatus.APPROVED &&
    statusValue !== ReturnStatus.REJECTED &&
    statusValue !== ReturnStatus.RECEIVED
  ) {
    return NextResponse.json({ error: "Choose a valid return status." }, { status: 400 });
  }
  const nextStatus = statusValue;
  try {
    await prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`SELECT "id" FROM "ReturnRequest" WHERE "id" = ${id} FOR UPDATE`;
      const returnRequest = await transaction.returnRequest.findUnique({
        where: { id },
        select: {
          id: true,
          status: true,
          restockedAt: true,
          items: { select: { quantity: true, orderItem: { select: { productId: true } } } },
        },
      });
      if (!returnRequest) throw new ReturnRequestNotFoundError();
      const allowed: Record<ReturnStatus, ReturnStatus[]> = {
        REQUESTED: [ReturnStatus.APPROVED, ReturnStatus.REJECTED],
        APPROVED: [ReturnStatus.RECEIVED, ReturnStatus.REJECTED],
        REJECTED: [],
        RECEIVED: [],
        REFUNDED: [],
      };
      if (!allowed[returnRequest.status].includes(nextStatus)) throw new InvalidReturnTransitionError();
      const updated = await transaction.returnRequest.updateMany({
        where: { id, status: returnRequest.status, restockedAt: returnRequest.restockedAt },
        data: {
          status: nextStatus,
          ...(nextStatus === ReturnStatus.RECEIVED ? { restockedAt: new Date() } : {}),
        },
      });
      if (updated.count !== 1) throw new InvalidReturnTransitionError();
      if (nextStatus === ReturnStatus.RECEIVED && !returnRequest.restockedAt) {
        for (const item of returnRequest.items) {
          if (!item.orderItem.productId) continue;
          await transaction.product.updateMany({
            where: { id: item.orderItem.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }
      await transaction.auditLog.create({
        data: {
          actorAdminId: admin.id,
          actorEmail: admin.email,
          action: "return.status_changed",
          entityType: "ReturnRequest",
          entityId: id,
          details: { fromStatus: returnRequest.status, toStatus: nextStatus },
        },
      });
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof ReturnRequestNotFoundError) {
      return NextResponse.json({ error: "Return request not found." }, { status: 404 });
    }
    if (error instanceof InvalidReturnTransitionError) {
      return NextResponse.json({ error: "That return status change is not allowed." }, { status: 409 });
    }
    throw error;
  }
}

class ReturnRequestNotFoundError extends Error {}
class InvalidReturnTransitionError extends Error {}
