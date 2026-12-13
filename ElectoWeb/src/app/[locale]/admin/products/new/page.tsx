import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ProductForm } from "@/components/product-form";
import { getAdminSession } from "@/lib/auth";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { isLocale, localeDirection, getMessages } from "@/lib/locales";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function NewProductPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();
  const admin = await getAdminSession();
  if (!admin) redirect(`/${localeParam}/admin/login`);
  if (!hasAdminPermission(admin, "products.manage")) redirect(`/${localeParam}/admin`);
  const messages = getMessages(localeParam);
  const categories = await prisma.category.findMany({
    orderBy: { nameEn: "asc" },
    select: { id: true, nameAr: true, nameEn: true, nameFr: true },
  });

  return (
    <main className="auth-shell" lang={localeParam} dir={localeDirection(localeParam)}>
      <header className="onboarding-top">
        <Link className="wordmark" href={`/${localeParam}/admin`}>souk<span>.</span></Link>
        <Link className="back-link" href={`/${localeParam}/admin`}>← {messages.dashboard}</Link>
      </header>
      <section className="auth-card product-form-card">
        <span className="eyebrow">{messages.products}</span>
        <h1>{messages.addProduct}</h1>
        <ProductForm locale={localeParam} categories={categories} />
      </section>
    </main>
  );
}
