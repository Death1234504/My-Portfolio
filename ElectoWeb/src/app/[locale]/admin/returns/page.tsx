import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ReturnStatusControl } from "@/components/admin/return-status-control";
import { getAdminSession } from "@/lib/auth";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { prisma } from "@/lib/db";
import { getMessages, isLocale, localeDirection } from "@/lib/locales";

export const dynamic = "force-dynamic";

export default async function AdminReturnsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();
  const admin = await getAdminSession();
  if (!admin) redirect(`/${localeParam}/admin/login`);
  if (!hasAdminPermission(admin, "returns.manage")) redirect(`/${localeParam}/admin`);
  const [settings, returns] = await Promise.all([
    prisma.shopSettings.findUnique({ where: { id: "store" }, select: { name: true } }),
    prisma.returnRequest.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        status: true,
        reason: true,
        customerNote: true,
        createdAt: true,
        order: { select: { orderNumber: true } },
        customer: { select: { name: true, email: true } },
        items: { select: { quantity: true, orderItem: { select: { productName: true } } } },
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
        <Link className="sidebar-link" href={`/${localeParam}/admin/orders`}>▤ <span>{messages.orders}</span></Link>
        <Link className="sidebar-link active" href={`/${localeParam}/admin/returns`}>↩ <span>{ar ? "طلبات الإرجاع" : fr ? "Retours" : "Returns"}</span></Link>
      </aside>
      <section className="admin-content">
        <header className="admin-topbar"><div><span className="eyebrow">{settings?.name ?? "souk"}</span><h1>{ar ? "طلبات الإرجاع" : fr ? "Demandes de retour" : "Return requests"}</h1></div><span className="product-total">{returns.length}</span></header>
        {returns.length === 0
          ? <section className="admin-panel"><div className="admin-empty"><h3>{ar ? "ستظهر طلبات الإرجاع هنا." : fr ? "Les demandes de retour apparaîtront ici." : "Return requests will appear here."}</h3></div></section>
          : <div className="admin-order-list">{returns.map((item) => (
            <article className="admin-order-card" key={item.id}>
              <div className="admin-order-heading"><div><strong>{item.order.orderNumber}</strong><small>{new Intl.DateTimeFormat(localeParam, { dateStyle: "medium", timeStyle: "short" }).format(item.createdAt)}</small></div><ReturnStatusControl id={item.id} status={item.status} locale={localeParam} /></div>
              <div className="admin-order-customer"><strong>{item.customer.name}</strong><a href={`mailto:${item.customer.email}`}>{item.customer.email}</a></div>
              <div className="admin-order-items">{item.items.map((returnItem, index) => <span key={`${item.id}-${index}`}>{returnItem.orderItem.productName} × {returnItem.quantity}</span>)}</div>
              <p className="return-reason"><strong>{ar ? "السبب" : fr ? "Motif" : "Reason"}:</strong> {item.reason}{item.customerNote ? ` · ${item.customerNote}` : ""}</p>
            </article>
          ))}</div>}
      </section>
    </main>
  );
}
