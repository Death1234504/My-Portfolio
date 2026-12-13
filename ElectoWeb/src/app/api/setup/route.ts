import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { createAdminSession } from "@/lib/auth";
import { isLocale } from "@/lib/locales";
import { isSameOriginRequest } from "@/lib/request-security";
import { consumeRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const rateLimit = await consumeRateLimit(request, "initial-setup", 5);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many setup attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } },
    );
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
  const storeName = typeof data.storeName === "string" ? data.storeName.trim() : "";
  const ownerName = typeof data.ownerName === "string" ? data.ownerName.trim() : "";
  const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
  const password = typeof data.password === "string" ? data.password : "";
  const defaultLocale = typeof data.defaultLocale === "string" ? data.defaultLocale : "";
  const currency = typeof data.currency === "string" ? data.currency : "";
  const logoUrl = typeof data.logoUrl === "string" ? data.logoUrl.trim() : "";

  if (!storeName || storeName.length > 100 || !ownerName || ownerName.length > 100) {
    return NextResponse.json({ error: "Enter a valid store and owner name." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    return NextResponse.json({ error: "Password must be between 8 and 72 characters." }, { status: 400 });
  }
  if (!isLocale(defaultLocale)) {
    return NextResponse.json({ error: "Choose a supported language." }, { status: 400 });
  }
  if (!["EGP", "USD", "EUR", "SAR"].includes(currency)) {
    return NextResponse.json({ error: "Choose a supported currency." }, { status: 400 });
  }
  if (logoUrl && !isValidUrl(logoUrl)) {
    return NextResponse.json({ error: "Enter a valid logo URL." }, { status: 400 });
  }

  const passwordHash = await hash(password, 12);
  try {
    const admin = await prisma.$transaction(async (transaction) => {
      if (await transaction.shopSettings.findUnique({ where: { id: "store" } })) {
        throw new SetupAlreadyCompleteError();
      }

      const createdAdmin = await transaction.adminUser.create({
        data: { name: ownerName, email, passwordHash },
        select: { id: true },
      });
      await transaction.shopSettings.create({
        data: {
          id: "store",
          name: storeName,
          logoUrl: logoUrl || null,
          defaultLocale,
          currency,
        },
      });
      return createdAdmin;
    });

    await createAdminSession(admin.id);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    if (error instanceof SetupAlreadyCompleteError) {
      return NextResponse.json({ error: "Store setup has already been completed." }, { status: 409 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "Store setup has already been completed." }, { status: 409 });
    }
    throw error;
  }
}

function isValidUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

class SetupAlreadyCompleteError extends Error {}
