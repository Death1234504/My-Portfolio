import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/request-security";
import { readCategoryBody, readCategoryNames } from "@/lib/category-validation";
import { createCategorySlug } from "@/lib/slugs";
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
  const data = await readCategoryBody(request);
  if (!data) return NextResponse.json({ error: "Invalid JSON request." }, { status: 400 });
  const names = readCategoryNames(data);
  if (!names) return NextResponse.json({ error: "Enter a category name in all three languages." }, { status: 400 });
  const { id } = await params;
  const updated = await prisma.$transaction(async (transaction) => {
    const current = await transaction.category.findUnique({ where: { id }, select: { nameEn: true } });
    if (!current) return false;
    await transaction.category.update({
      where: { id },
      data: { ...names, slug: createCategorySlug(names.nameEn) },
    });
    await transaction.auditLog.create({
      data: {
        actorAdminId: admin.id,
        actorEmail: admin.email,
        action: "category.updated",
        entityType: "Category",
        entityId: id,
        details: { previousNameEn: current.nameEn, nameEn: names.nameEn },
      },
    });
    return true;
  });
  return updated
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: "Category not found." }, { status: 404 });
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
    const current = await transaction.category.findUnique({ where: { id }, select: { nameEn: true } });
    if (!current) return false;
    await transaction.category.delete({ where: { id } });
    await transaction.auditLog.create({
      data: {
        actorAdminId: admin.id,
        actorEmail: admin.email,
        action: "category.deleted",
        entityType: "Category",
        entityId: id,
        details: { nameEn: current.nameEn },
      },
    });
    return true;
  });
  return deleted
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: "Category not found." }, { status: 404 });
}
