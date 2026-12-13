import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CommerceManager } from "@/components/admin/commerce-manager";
import { SignOutButton } from "@/components/sign-out-button";
import { getAdminSession } from "@/lib/auth";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { prisma } from "@/lib/db";
import { getMessages, isLocale, localeDirection } from "@/lib/locales";

export const dynamic = "force-dynamic";

export default async function AdminShippingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();
  const admin = await getAdminSession();
  if (!admin) redirect(`/${localeParam}/admin/login`);
  if (!hasAdminPermission(admin, "shipping.manage") || !hasAdminPermission(admin, "coupons.manage")) {
    redirect(`/${localeParam}/admin`);
  }
  const settings = await prisma.shopSettings.findUnique({ where: { id: "store" }, select: { name: true } });
  const messages = getMessages(localeParam);
  const ar = localeParam === "ar";
  const fr = localeParam === "fr";
  return (
    <main className="admin-shell" lang={localeParam} dir={localeDirection(localeParam)}>
      <aside className="admin-sidebar">
        <Link className="wordmark" href={`/${localeParam}`}>{settings?.name ?? "souk"}<span>.</span></Link>
        <Link className="sidebar-link" href={`/${localeParam}/admin`}>◫ <span>{messages.dashboard}</span></Link>
        <Link className="sidebar-link" href={`/${localeParam}/admin/products`}>◇ <span>{messages.products}</span></Link>
        <Link className="sidebar-link" href={`/${localeParam}/admin/categories`}>▦ <span>{ar ? "الفئات" : fr ? "Catégories" : "Categories"}</span></Link>
        <Link className="sidebar-link" href={`/${localeParam}/admin/orders`}>▤ <span>{messages.orders}</span></Link>
        <Link className="sidebar-link active" href={`/${localeParam}/admin/shipping`}>⇢ <span>{ar ? "الشحن والكوبونات" : fr ? "Livraison et codes" : "Shipping and coupons"}</span></Link>
        <div className="sidebar-logout"><SignOutButton label={messages.signOut} locale={localeParam} /></div>
      </aside>
      <section className="admin-content">
        <header className="admin-topbar"><div><span className="eyebrow">{settings?.name ?? "souk"}</span><h1>{ar ? "الشحن والكوبونات" : fr ? "Livraison et codes promo" : "Shipping and coupons"}</h1></div><div className="admin-user"><span className="avatar">{admin.name.charAt(0).toUpperCase()}</span><div><strong>{admin.name}</strong><small>{admin.email}</small></div></div></header>
        <CommerceManager locale={localeParam} />
      </section>
    </main>
  );
}
