import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { prisma } from "@/lib/db";
import { getMessages, isLocale, localeDirection } from "@/lib/locales";

export const dynamic = "force-dynamic";

export default async function AdminActivityPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();
  const admin = await getAdminSession();
  if (!admin) redirect(`/${localeParam}/admin/login`);
  if (!hasAdminPermission(admin, "reports.view")) redirect(`/${localeParam}/admin`);
  const [settings, events] = await Promise.all([
    prisma.shopSettings.findUnique({ where: { id: "store" }, select: { name: true } }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true,
        action: true,
        entityType: true,
        entityId: true,
        actorEmail: true,
        createdAt: true,
        actorAdmin: { select: { name: true } },
      },
    }),
  ]);
  const messages = getMessages(localeParam);
  const ar = localeParam === "ar";
  const fr = localeParam === "fr";
  return (
    <main className="admin-shell" lang={localeParam} dir={localeDirection(localeParam)}>
      <aside className="admin-sidebar">
        <Link className="wordmark" href={`/${localeParam}`}>{settings?.name ?? "souk"}<span>.</span></Link>
        <Link className="sidebar-link" href={`/${localeParam}/admin`}>◫ <span>{messages.dashboard}</span></Link>
        <Link className="sidebar-link active" href={`/${localeParam}/admin/activity`}>◷ <span>{ar ? "سجل النشاط" : fr ? "Journal d’activité" : "Activity log"}</span></Link>
        <Link className="sidebar-link" href={`/${localeParam}/admin/orders`}>▤ <span>{messages.orders}</span></Link>
      </aside>
      <section className="admin-content">
        <header className="admin-topbar"><div><span className="eyebrow">{settings?.name ?? "souk"}</span><h1>{ar ? "سجل النشاط" : fr ? "Journal d’activité" : "Activity log"}</h1></div><span className="product-total">{events.length} {ar ? "نشاط" : fr ? "événement(s)" : "events"}</span></header>
        <section className="admin-panel">
          {events.length === 0
            ? <div className="admin-empty"><h3>{ar ? "سيظهر النشاط الإداري هنا." : fr ? "Les actions administratives apparaîtront ici." : "Admin activity will appear here."}</h3></div>
            : <div className="activity-list">{events.map((event) => (
              <article className="activity-row" key={event.id}>
                <div><strong>{event.action}</strong><small>{event.entityType} · {event.entityId}</small></div>
                <div><span>{event.actorAdmin?.name ?? event.actorEmail ?? (ar ? "النظام" : fr ? "Système" : "System")}</span><small>{new Intl.DateTimeFormat(localeParam, { dateStyle: "medium", timeStyle: "short" }).format(event.createdAt)}</small></div>
              </article>
            ))}</div>}
        </section>
      </section>
    </main>
  );
}
