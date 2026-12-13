import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { prisma } from "@/lib/db";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!hasAdminPermission(admin, "returns.manage")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  const returns = await prisma.returnRequest.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      status: true,
      reason: true,
      customerNote: true,
      adminNote: true,
      createdAt: true,
      order: { select: { orderNumber: true } },
      customer: { select: { name: true, email: true } },
      items: {
        select: {
          quantity: true,
          orderItem: { select: { productName: true } },
        },
      },
    },
  });
  return NextResponse.json({
    returns: returns.map((item) => ({
      ...item,
      createdAt: item.createdAt.toISOString(),
    })),
  });
}
