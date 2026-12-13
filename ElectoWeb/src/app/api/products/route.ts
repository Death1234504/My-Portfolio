import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminSession } from "@/lib/auth";
import { createProductSlug } from "@/lib/slugs";
import { isSameOriginRequest } from "@/lib/request-security";
import { hasAdminPermission } from "@/lib/admin-permissions";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!hasAdminPermission(admin, "products.manage")) {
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
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const data = body as Record<string, unknown>;
  const nameAr = typeof data.nameAr === "string" ? data.nameAr.trim() : "";
  const nameEn = typeof data.nameEn === "string" ? data.nameEn.trim() : "";
  const nameFr = typeof data.nameFr === "string" ? data.nameFr.trim() : "";
  const price = typeof data.price === "string" ? Number(data.price) : Number.NaN;
  const stock = typeof data.stock === "string" ? Number(data.stock) : Number.NaN;
  const imageUrl = typeof data.imageUrl === "string" ? data.imageUrl.trim() : "";
  const description = typeof data.description === "string" ? data.description.trim() : "";
  const categoryId = typeof data.categoryId === "string" && data.categoryId ? data.categoryId : null;

  if (!nameAr || !nameEn || !nameFr || [nameAr, nameEn, nameFr].some((name) => name.length > 160)) {
    return NextResponse.json({ error: "Enter product names in Arabic, English, and French." }, { status: 400 });
  }
  if (!Number.isFinite(price) || price < 0 || price > 999999999) {
    return NextResponse.json({ error: "Enter a valid product price." }, { status: 400 });
  }
  if (!Number.isInteger(stock) || stock < 0 || stock > 2147483647) {
    return NextResponse.json({ error: "Enter a valid stock quantity." }, { status: 400 });
  }
  if (imageUrl && !isValidUrl(imageUrl)) {
    return NextResponse.json({ error: "Enter a valid image URL." }, { status: 400 });
  }
  if (description.length > 5000) {
    return NextResponse.json({ error: "Description is too long." }, { status: 400 });
  }
  if (categoryId && !(await prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } }))) {
    return NextResponse.json({ error: "Choose an existing category." }, { status: 400 });
  }

  const product = await prisma.$transaction(async (transaction) => {
    const created = await transaction.product.create({
      data: {
        nameAr,
        nameEn,
        nameFr,
        slug: createProductSlug(nameEn),
        description: description || null,
        price,
        stock,
        imageUrl: imageUrl || null,
        categoryId,
        active: true,
      },
      select: { id: true },
    });
    await transaction.auditLog.create({
      data: {
        actorAdminId: admin.id,
        actorEmail: admin.email,
        action: "product.created",
        entityType: "Product",
        entityId: created.id,
        details: { nameEn, price: String(price), stock },
      },
    });
    return created;
  });
  return NextResponse.json({ id: product.id }, { status: 201 });
}

function isValidUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}
