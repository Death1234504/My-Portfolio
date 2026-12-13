import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { isSameOriginRequest } from "@/lib/request-security";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!hasAdminPermission(admin, "shipping.manage")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  const [carriers, rates] = await Promise.all([
    prisma.shippingCarrier.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, trackingUrlTemplate: true, active: true },
    }),
    prisma.shippingRate.findMany({
      orderBy: [{ governorate: "asc" }, { city: "asc" }],
      select: {
        id: true,
        governorate: true,
        city: true,
        price: true,
        active: true,
        carrier: { select: { id: true, name: true } },
      },
    }),
  ]);
  return NextResponse.json({
    carriers,
    rates: rates.map((rate) => ({ ...rate, price: rate.price.toString() })),
  });
}

export async function POST(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!hasAdminPermission(admin, "shipping.manage")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const body = await readBody(request);
  if (!body) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  if (body.kind === "carrier") {
    const name = readText(body.name, 100);
    const trackingUrlTemplate = body.trackingUrlTemplate === ""
      ? null
      : readText(body.trackingUrlTemplate, 500);
    if (!name || (body.trackingUrlTemplate && !trackingUrlTemplate)) {
      return NextResponse.json({ error: "Enter a valid carrier name and tracking URL." }, { status: 400 });
    }
    if (
      trackingUrlTemplate &&
      (!/^https?:\/\//i.test(trackingUrlTemplate) || !trackingUrlTemplate.includes("{tracking}"))
    ) {
      return NextResponse.json({ error: "Tracking URL must contain {tracking}." }, { status: 400 });
    }
    const carrier = await prisma.$transaction(async (transaction) => {
      const created = await transaction.shippingCarrier.create({
        data: { name, trackingUrlTemplate },
        select: { id: true },
      });
      await recordAdminAction(transaction, admin, "shipping.carrier_created", created.id, { name });
      return created;
    });
    return NextResponse.json({ id: carrier.id }, { status: 201 });
  }

  if (body.kind === "rate") {
    const governorate = readText(body.governorate, 100);
    const city = body.city === "" ? null : readText(body.city, 100);
    const price = readPrice(body.price);
    const carrierId = body.carrierId === "" ? null : readText(body.carrierId, 100);
    if (!governorate || (body.city && !city) || price === null || (body.carrierId && !carrierId)) {
      return NextResponse.json({ error: "Enter a valid destination and shipping price." }, { status: 400 });
    }
    if (carrierId) {
      const carrier = await prisma.shippingCarrier.findFirst({ where: { id: carrierId, active: true }, select: { id: true } });
      if (!carrier) return NextResponse.json({ error: "Choose an active carrier." }, { status: 400 });
    }
    const rate = await prisma.$transaction(async (transaction) => {
      const created = await transaction.shippingRate.create({
        data: {
          governorate,
          city,
          price: new Prisma.Decimal(price),
          carrierId,
        },
        select: { id: true },
      });
      await recordAdminAction(transaction, admin, "shipping.rate_created", created.id, { governorate, city, price });
      return created;
    });
    return NextResponse.json({ id: rate.id }, { status: 201 });
  }

  return NextResponse.json({ error: "Choose a valid shipping item type." }, { status: 400 });
}

export async function PATCH(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!hasAdminPermission(admin, "shipping.manage")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const body = await readBody(request);
  if (!body || typeof body.id !== "string" || body.id.length > 100 || typeof body.active !== "boolean") {
    return NextResponse.json({ error: "Invalid status update." }, { status: 400 });
  }
  if (body.kind !== "carrier" && body.kind !== "rate") {
    return NextResponse.json({ error: "Choose a valid shipping item type." }, { status: 400 });
  }
  const { id, active, kind } = body;
  const updatedCount = await prisma.$transaction(async (transaction) => {
    const result = kind === "carrier"
      ? await transaction.shippingCarrier.updateMany({ where: { id }, data: { active } })
      : await transaction.shippingRate.updateMany({ where: { id }, data: { active } });
    if (result.count) {
      await recordAdminAction(transaction, admin, `shipping.${kind}_status_changed`, id, { active });
    }
    return result.count;
  });
  if (!updatedCount) return NextResponse.json({ error: "Shipping item not found." }, { status: 404 });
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

function readText(value: unknown, maximum: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text && text.length <= maximum ? text : null;
}

function readPrice(value: unknown): string | null {
  return typeof value === "string" && /^\d{1,10}(?:\.\d{1,2})?$/.test(value) ? value : null;
}

async function recordAdminAction(
  transaction: Prisma.TransactionClient,
  admin: { id: string; email: string },
  action: string,
  entityId: string,
  details: Prisma.InputJsonValue,
) {
  await transaction.auditLog.create({
    data: {
      actorAdminId: admin.id,
      actorEmail: admin.email,
      action,
      entityType: "Shipping",
      entityId,
      details,
    },
  });
}
