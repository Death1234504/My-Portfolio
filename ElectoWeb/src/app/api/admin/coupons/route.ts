import { NextResponse } from "next/server";
import { CouponType, Prisma } from "@prisma/client";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { isSameOriginRequest } from "@/lib/request-security";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!hasAdminPermission(admin, "coupons.manage")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  const coupons = await prisma.coupon.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      code: true,
      type: true,
      value: true,
      minimumOrder: true,
      maximumUses: true,
      maximumUsesPerCustomer: true,
      totalUses: true,
      startsAt: true,
      endsAt: true,
      active: true,
    },
  });
  return NextResponse.json({
    coupons: coupons.map((coupon) => ({
      ...coupon,
      value: coupon.value.toString(),
      minimumOrder: coupon.minimumOrder?.toString() ?? null,
    })),
  });
}

export async function POST(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!hasAdminPermission(admin, "coupons.manage")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const body = await readBody(request);
  const code = typeof body?.code === "string" ? body.code.trim().toUpperCase() : "";
  const typeValue = body?.type;
  const value = readAmount(body?.value);
  const minimumOrder = body?.minimumOrder === "" ? null : readAmount(body?.minimumOrder);
  const maximumUses = body?.maximumUses === "" ? null : readPositiveInteger(body?.maximumUses);
  const maximumUsesPerCustomer = body ? readPositiveInteger(body.maximumUsesPerCustomer) : null;
  const startsAt = readDate(body?.startsAt);
  const endsAt = readDate(body?.endsAt);
  if (
    !body ||
    !/^[A-Z0-9_-]{3,40}$/.test(code) ||
    !Object.values(CouponType).includes(typeValue as CouponType) ||
    value === null ||
    (body.minimumOrder !== "" && body.minimumOrder !== undefined && minimumOrder === null) ||
    (body.maximumUses !== "" && body.maximumUses !== undefined && maximumUses === null) ||
    maximumUsesPerCustomer === null ||
    (body.startsAt && !startsAt) ||
    (body.endsAt && !endsAt) ||
    (startsAt && endsAt && startsAt >= endsAt) ||
    (typeValue === CouponType.PERCENTAGE && new Prisma.Decimal(value).greaterThan(100))
  ) {
    return NextResponse.json({ error: "Enter valid coupon details." }, { status: 400 });
  }
  let coupon: { id: string } | null;
  try {
    coupon = await prisma.$transaction(async (transaction) => {
      const created = await transaction.coupon.create({
        data: {
          code,
          type: typeValue as CouponType,
          value: new Prisma.Decimal(value),
          minimumOrder: minimumOrder === null ? null : new Prisma.Decimal(minimumOrder),
          maximumUses,
          maximumUsesPerCustomer,
          startsAt,
          endsAt,
        },
        select: { id: true },
      });
      await transaction.auditLog.create({
        data: {
          actorAdminId: admin.id,
          actorEmail: admin.email,
          action: "coupon.created",
          entityType: "Coupon",
          entityId: created.id,
          details: { code, type: typeValue as CouponType },
        },
      });
      return created;
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      coupon = null;
    } else {
      throw error;
    }
  }
  if (!coupon) return NextResponse.json({ error: "That coupon code already exists." }, { status: 409 });
  return NextResponse.json({ id: coupon.id }, { status: 201 });
}

export async function PATCH(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!hasAdminPermission(admin, "coupons.manage")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const body = await readBody(request);
  if (!body || typeof body.id !== "string" || body.id.length > 100 || typeof body.active !== "boolean") {
    return NextResponse.json({ error: "Invalid coupon status update." }, { status: 400 });
  }
  const { id, active } = body;
  const updated = await prisma.$transaction(async (transaction) => {
    const result = await transaction.coupon.updateMany({
      where: { id },
      data: { active },
    });
    if (result.count) {
      await transaction.auditLog.create({
        data: {
          actorAdminId: admin.id,
          actorEmail: admin.email,
          action: "coupon.status_changed",
          entityType: "Coupon",
          entityId: id,
          details: { active },
        },
      });
    }
    return result;
  });
  if (!updated.count) return NextResponse.json({ error: "Coupon not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  let body: unknown;
  try {
    body = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
  return body && typeof body === "object" && !Array.isArray(body)
    ? body as Record<string, unknown>
    : null;
}

function readAmount(value: unknown): string | null {
  return typeof value === "string" && /^\d{1,10}(?:\.\d{1,2})?$/.test(value) ? value : null;
}

function readPositiveInteger(value: unknown): number | null {
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value > 0 &&
    value <= 2147483647
    ? value
    : null;
}

function readDate(value: unknown): Date | null {
  if (value === undefined || value === "") return null;
  if (typeof value !== "string") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
