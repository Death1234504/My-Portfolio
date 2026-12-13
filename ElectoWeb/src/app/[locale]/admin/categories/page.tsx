import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CategoryManager } from "@/components/category-manager";
import { getAdminSession } from "@/lib/auth";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { prisma } from "@/lib/db";
import { getMessages, isLocale, localeDirection } from "@/lib/locales";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();
  const admin = await getAdminSession();
  if (!admin) redirect(`/${localeParam}/admin/login`);
  if (!hasAdminPermission(admin, "products.manage")) redirect(`/${localeParam}/admin`);
  const categories = await prisma.category.findMany({
    orderBy: { nameEn: "asc" },
    select: { id: true, nameAr: true, nameEn: true, nameFr: true, _count: { select: { products: true } } },
  });
  const messages = getMessages(localeParam);
  const title = localeParam === "ar" ? "إدارة الفئات" : localeParam === "fr" ? "Gestion des catégories" : "Manage categories";

  return (
    <main className="admin-shell" lang={localeParam} dir={localeDirection(localeParam)}>
      <aside className="admin-sidebar">
        <Link className="wordmark" href={`/${localeParam}`}>souk<span>.</span></Link>
        <Link className="sidebar-link" href={`/${localeParam}/admin`}>◫ <span>{messages.dashboard}</span></Link>
        <Link className="sidebar-link" href={`/${localeParam}/admin/products`}>◇ <span>{messages.products}</span></Link>
        <Link className="sidebar-link active" href={`/${localeParam}/admin/categories`}>▦ <span>{localeParam === "ar" ? "الفئات" : localeParam === "fr" ? "Catégories" : "Categories"}</span></Link>
        <Link className="sidebar-link" href={`/${localeParam}/admin/orders`}>▤ <span>{messages.orders}</span></Link>
      </aside>
      <section className="admin-content">
        <header className="admin-topbar"><div><span className="eyebrow">{messages.products}</span><h1>{title}</h1></div></header>
        <CategoryManager locale={localeParam} categories={categories.map(({ _count, ...category }) => ({ ...category, products: _count.products }))} />
      </section>
    </main>
  );
}
