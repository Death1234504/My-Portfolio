import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { StoreSettingsForm } from "@/components/admin/store-settings-form";
import { getAdminSession } from "@/lib/auth";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { prisma } from "@/lib/db";
import { getMessages, isLocale, localeDirection } from "@/lib/locales";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();
  const admin = await getAdminSession();
  if (!admin) redirect(`/${localeParam}/admin/login`);
  if (!hasAdminPermission(admin, "settings.manage")) redirect(`/${localeParam}/admin`);
  const settings = await prisma.shopSettings.findUnique({ where: { id: "store" } });
  if (!settings) redirect(`/${localeParam}`);
  const messages = getMessages(localeParam);
  const ar = localeParam === "ar";
  const fr = localeParam === "fr";
  return (
    <main className="admin-shell" lang={localeParam} dir={localeDirection(localeParam)}>
      <aside className="admin-sidebar">
        <Link className="wordmark" href={`/${localeParam}`}>{settings.name}<span>.</span></Link>
        <Link className="sidebar-link" href={`/${localeParam}/admin`}>◫ <span>{messages.dashboard}</span></Link>
        <Link className="sidebar-link active" href={`/${localeParam}/admin/settings`}>⚙ <span>{ar ? "إعدادات المتجر" : fr ? "Paramètres" : "Store settings"}</span></Link>
      </aside>
      <section className="admin-content">
        <header className="admin-topbar"><div><span className="eyebrow">{settings.name}</span><h1>{ar ? "إعدادات المتجر" : fr ? "Paramètres de la boutique" : "Store settings"}</h1></div><div className="admin-user"><span className="avatar">{admin.name.charAt(0).toUpperCase()}</span><div><strong>{admin.name}</strong><small>{admin.email}</small></div></div></header>
        <section className="admin-panel">
          <p className="muted">{ar ? "تؤثر إعدادات الضريبة والشحن على عروض الأسعار والطلبات الجديدة فقط." : fr ? "Les paramètres de taxe et de livraison s’appliquent aux nouveaux devis et commandes." : "Tax and shipping settings apply to new quotes and orders only."}</p>
          <StoreSettingsForm settings={{
            name: settings.name,
            currency: settings.currency,
            contactEmail: settings.contactEmail,
            contactPhone: settings.contactPhone,
            taxEnabled: settings.taxEnabled,
            taxRate: settings.taxRate.toString(),
            defaultShippingCost: settings.defaultShippingCost.toString(),
            freeShippingThreshold: settings.freeShippingThreshold?.toString() ?? null,
            codEnabled: settings.codEnabled,
            shippingPolicy: settings.shippingPolicy,
            returnPolicy: settings.returnPolicy,
          }} locale={localeParam} />
        </section>
      </section>
    </main>
  );
}
