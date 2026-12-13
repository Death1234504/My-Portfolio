import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/request-security";
import { createCategorySlug } from "@/lib/slugs";
import { readCategoryBody, readCategoryNames } from "@/lib/category-validation";
import { hasAdminPermission } from "@/lib/admin-permissions";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!hasAdminPermission(admin, "products.manage")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  const data = await readCategoryBody(request);
  if (!data) return NextResponse.json({ error: "Invalid JSON request." }, { status: 400 });
  const names = readCategoryNames(data);
  if (!names) return NextResponse.json({ error: "Enter a category name in all three languages." }, { status: 400 });

  const category = await prisma.$transaction(async (transaction) => {
    const created = await transaction.category.create({
      data: { ...names, slug: createCategorySlug(names.nameEn) },
      select: { id: true },
    });
    await transaction.auditLog.create({
      data: {
        actorAdminId: admin.id,
        actorEmail: admin.email,
        action: "category.created",
        entityType: "Category",
        entityId: created.id,
        details: { nameEn: names.nameEn },
      },
    });
    return created;
  });
  return NextResponse.json({ id: category.id }, { status: 201 });
}
