import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ProductForm } from "@/components/product-form";
import { getAdminSession } from "@/lib/auth";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { prisma } from "@/lib/db";
import { getMessages, isLocale, localeDirection } from "@/lib/locales";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale: localeParam, id } = await params;
  if (!isLocale(localeParam)) notFound();
  const admin = await getAdminSession();
  if (!admin) redirect(`/${localeParam}/admin/login`);
  if (!hasAdminPermission(admin, "products.manage")) redirect(`/${localeParam}/admin`);
  const [product, categories] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        nameAr: true,
        nameEn: true,
        nameFr: true,
        description: true,
        price: true,
        stock: true,
        imageUrl: true,
        categoryId: true,
      },
    }),
    prisma.category.findMany({
      orderBy: { nameEn: "asc" },
      select: { id: true, nameAr: true, nameEn: true, nameFr: true },
    }),
  ]);
  if (!product) notFound();
  const messages = getMessages(localeParam);

  return (
    <main className="auth-shell" lang={localeParam} dir={localeDirection(localeParam)}>
      <header className="onboarding-top">
        <Link className="wordmark" href={`/${localeParam}/admin`}>souk<span>.</span></Link>
        <Link className="back-link" href={`/${localeParam}/admin/products`}>← {messages.products}</Link>
      </header>
      <section className="auth-card product-form-card">
        <span className="eyebrow">{messages.products}</span>
        <h1>{localeParam === "ar" ? "تعديل المنتج" : localeParam === "fr" ? "Modifier le produit" : "Edit product"}</h1>
        <ProductForm
          locale={localeParam}
          product={{ ...product, price: product.price.toString() }}
          categories={categories}
        />
      </section>
    </main>
  );
}
