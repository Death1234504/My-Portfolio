import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";

const cookieName = "souk_admin_session";
const customerCookieName = "souk_customer_session";
const sessionLifetimeMs = 1000 * 60 * 60 * 24 * 7;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createAdminSession(adminId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + sessionLifetimeMs);
  await prisma.adminSession.create({
    data: { adminId, tokenHash: hashToken(token), expiresAt },
  });

  const cookieStore = await cookies();
  cookieStore.set(cookieName, token, {
    httpOnly: true,
    secure:
      process.env.NODE_ENV === "production" ||
      process.env.SESSION_COOKIE_SECURE === "true",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function getAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(cookieName)?.value;
  if (!token) return null;

  const session = await prisma.adminSession.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { admin: { select: { id: true, name: true, email: true, role: true, active: true } } },
  });

  if (!session || session.expiresAt <= new Date() || !session.admin.active) return null;
  return session.admin;
}

export async function deleteAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(cookieName)?.value;
  if (token) {
    await prisma.adminSession.deleteMany({
      where: { tokenHash: hashToken(token) },
    });
  }
  cookieStore.delete(cookieName);
}

export async function createCustomerSession(customerId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + sessionLifetimeMs);
  await prisma.customerSession.create({
    data: { customerId, tokenHash: hashToken(token), expiresAt },
  });

  const cookieStore = await cookies();
  cookieStore.set(customerCookieName, token, {
    httpOnly: true,
    secure:
      process.env.NODE_ENV === "production" ||
      process.env.SESSION_COOKIE_SECURE === "true",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function getCustomerSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(customerCookieName)?.value;
  if (!token) return null;

  const session = await prisma.customerSession.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { customer: { select: { id: true, name: true, email: true } } },
  });

  if (!session || session.expiresAt <= new Date()) return null;
  return session.customer;
}

export async function deleteCustomerSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(customerCookieName)?.value;
  if (token) {
    await prisma.customerSession.deleteMany({
      where: { tokenHash: hashToken(token) },
    });
  }
  cookieStore.delete(customerCookieName);
}
