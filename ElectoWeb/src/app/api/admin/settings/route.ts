import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getAdminSession } from "@/lib/auth";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { prisma } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/request-security";

const currencies = ["EGP", "USD", "EUR", "SAR"];

export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!hasAdminPermission(admin, "settings.manage")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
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
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const data = body as Record<string, unknown>;
  const name = readText(data.name, 100);
  const currency = typeof data.currency === "string" && currencies.includes(data.currency) ? data.currency : null;
  const contactEmail = data.contactEmail === "" ? null : readEmail(data.contactEmail);
  const contactPhone = data.contactPhone === "" ? null : readText(data.contactPhone, 40);
  const taxRate = readAmount(data.taxRate);
  const defaultShippingCost = readAmount(data.defaultShippingCost);
  const freeShippingThreshold = data.freeShippingThreshold === "" ? null : readAmount(data.freeShippingThreshold);
  const shippingPolicy = data.shippingPolicy === "" ? null : readText(data.shippingPolicy, 5000);
  const returnPolicy = data.returnPolicy === "" ? null : readText(data.returnPolicy, 5000);
  if (
    !name ||
    !currency ||
    (typeof data.contactEmail !== "string" || (data.contactEmail !== "" && !contactEmail)) ||
    (typeof data.contactPhone !== "string" || (data.contactPhone !== "" && !contactPhone)) ||
    taxRate === null ||
    new Prisma.Decimal(taxRate).greaterThan(100) ||
    defaultShippingCost === null ||
    (typeof data.freeShippingThreshold !== "string" || (data.freeShippingThreshold !== "" && freeShippingThreshold === null)) ||
    (typeof data.shippingPolicy !== "string" || (data.shippingPolicy !== "" && shippingPolicy === null)) ||
    (typeof data.returnPolicy !== "string" || (data.returnPolicy !== "" && returnPolicy === null)) ||
    typeof data.taxEnabled !== "boolean" ||
    typeof data.codEnabled !== "boolean"
  ) {
    return NextResponse.json({ error: "Enter valid store settings." }, { status: 400 });
  }

  const updated = await prisma.$transaction(async (transaction) => {
    const settings = await transaction.shopSettings.update({
      where: { id: "store" },
      data: {
        name,
        currency,
        contactEmail,
        contactPhone,
        taxEnabled: data.taxEnabled as boolean,
        taxRate: new Prisma.Decimal(taxRate),
        defaultShippingCost: new Prisma.Decimal(defaultShippingCost),
        freeShippingThreshold: freeShippingThreshold === null ? null : new Prisma.Decimal(freeShippingThreshold),
        codEnabled: data.codEnabled as boolean,
        shippingPolicy,
        returnPolicy,
      },
      select: { id: true },
    });
    await transaction.auditLog.create({
      data: {
        actorAdminId: admin.id,
        actorEmail: admin.email,
        action: "store.settings_updated",
        entityType: "ShopSettings",
        entityId: settings.id,
        details: { currency, taxEnabled: data.taxEnabled, codEnabled: data.codEnabled },
      },
    });
    return settings;
  });
  return NextResponse.json({ ok: true, id: updated.id });
}

function readText(value: unknown, maximum: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text && text.length <= maximum ? text : null;
}

function readEmail(value: unknown): string | null {
  const email = readText(value, 254)?.toLowerCase();
  return email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

function readAmount(value: unknown): string | null {
  return typeof value === "string" && /^\d{1,10}(?:\.\d{1,2})?$/.test(value) ? value : null;
}
