import { NextResponse } from "next/server";
import { compare } from "bcryptjs";
import { createCustomerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/request-security";
import { consumeRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const rateLimit = await consumeRateLimit(request, "customer-login", 10);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many sign-in attempts. Try again later." },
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
  const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
  const password = typeof data.password === "string" ? data.password : "";
  if (!email || email.length > 254 || Buffer.byteLength(password, "utf8") > 72) {
    return NextResponse.json({ error: "The email or password is incorrect." }, { status: 401 });
  }
  const customer = await prisma.customer.findUnique({ where: { email } });
  if (!customer || !(await compare(password, customer.passwordHash))) {
    return NextResponse.json({ error: "The email or password is incorrect." }, { status: 401 });
  }
  await createCustomerSession(customer.id);
  return NextResponse.json({ ok: true });
}
