import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/request-security";
import { hasAdminPermission } from "@/lib/admin-permissions";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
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
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const data = body as Record<string, unknown>;

  if (typeof data.active === "boolean" && Object.keys(data).length === 1) {
    const updated = await prisma.$transaction(async (transaction) => {
      const result = await transaction.product.updateMany({ where: { id }, data: { active: data.active as boolean } });
      if (result.count) {
        await transaction.auditLog.create({
          data: {
            actorAdminId: admin.id,
            actorEmail: admin.email,
            action: "product.visibility_changed",
            entityType: "Product",
            entityId: id,
            details: { active: data.active as boolean },
          },
        });
      }
      return result.count;
    });
    return updated ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const nameAr = typeof data.nameAr === "string" ? data.nameAr.trim() : "";
  const nameEn = typeof data.nameEn === "string" ? data.nameEn.trim() : "";
  const nameFr = typeof data.nameFr === "string" ? data.nameFr.trim() : "";
  const price = typeof data.price === "string" || typeof data.price === "number" ? Number(data.price) : Number.NaN;
  const stock = typeof data.stock === "string" || typeof data.stock === "number" ? Number(data.stock) : Number.NaN;
  const description = typeof data.description === "string" ? data.description.trim() : "";
  const imageUrl = typeof data.imageUrl === "string" ? data.imageUrl.trim() : "";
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
  if (description.length > 5000) {
    return NextResponse.json({ error: "Description is too long." }, { status: 400 });
  }
  if (imageUrl && !isValidUrl(imageUrl)) {
    return NextResponse.json({ error: "Enter a valid image URL." }, { status: 400 });
  }
  if (categoryId && !(await prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } }))) {
    return NextResponse.json({ error: "Choose an existing category." }, { status: 400 });
  }

  const updated = await prisma.$transaction(async (transaction) => {
    const current = await transaction.product.findUnique({
      where: { id },
      select: { nameEn: true, price: true, stock: true },
    });
    if (!current) return false;
    await transaction.product.update({
      where: { id },
      data: {
        nameAr,
        nameEn,
        nameFr,
        description: description || null,
        price,
        stock,
        imageUrl: imageUrl || null,
        categoryId,
      },
    });
    await transaction.auditLog.create({
      data: {
        actorAdminId: admin.id,
        actorEmail: admin.email,
        action: "product.updated",
        entityType: "Product",
        entityId: id,
        details: {
          previousNameEn: current.nameEn,
          nameEn,
          previousPrice: current.price.toString(),
          price: String(price),
          previousStock: current.stock,
          stock,
        },
      },
    });
    return true;
  });
  return updated
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: "Product not found." }, { status: 404 });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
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
  const { id } = await params;
  const deleted = await prisma.$transaction(async (transaction) => {
    const current = await transaction.product.findUnique({ where: { id }, select: { nameEn: true } });
    if (!current) return false;
    await transaction.product.delete({ where: { id } });
    await transaction.auditLog.create({
      data: {
        actorAdminId: admin.id,
        actorEmail: admin.email,
        action: "product.deleted",
        entityType: "Product",
        entityId: id,
        details: { nameEn: current.nameEn },
      },
    });
    return true;
  });
  return deleted
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: "Product not found." }, { status: 404 });
}

function isValidUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}
