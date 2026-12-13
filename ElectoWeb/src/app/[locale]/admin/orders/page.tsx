import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { OrderStatusControl } from "@/components/order-status-control";
import { OrderTrackingControl } from "@/components/admin/order-tracking-control";
import { OrderNotesControl } from "@/components/admin/order-notes-control";
import { getAdminSession } from "@/lib/auth";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { prisma } from "@/lib/db";
import { getMessages, isLocale, localeDirection } from "@/lib/locales";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();
  const admin = await getAdminSession();
  if (!admin) redirect(`/${localeParam}/admin/login`);
  if (!hasAdminPermission(admin, "orders.manage")) redirect(`/${localeParam}/admin`);
  const [orders, settings, carriers] = await Promise.all([
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        orderNumber: true,
        status: true,
        total: true,
        currency: true,
        paymentMethod: true,
        trackingNumber: true,
        shippingCarrierId: true,
        createdAt: true,
        shippingName: true,
        shippingPhone: true,
        city: true,
        governorate: true,
        customer: { select: { email: true } },
        items: { select: { productName: true, quantity: true } },
        internalNotes: {
          orderBy: { createdAt: "desc" },
          select: { id: true, body: true, createdAt: true, actorAdmin: { select: { name: true } } },
        },
      },
    }),
    prisma.shopSettings.findUnique({ where: { id: "store" }, select: { name: true } }),
    prisma.shippingCarrier.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, trackingUrlTemplate: true, active: true },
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
        <Link className="sidebar-link" href={`/${localeParam}/admin/products`}>◇ <span>{messages.products}</span></Link>
        <Link className="sidebar-link" href={`/${localeParam}/admin/categories`}>▦ <span>{ar ? "الفئات" : fr ? "Catégories" : "Categories"}</span></Link>
        <Link className="sidebar-link active" href={`/${localeParam}/admin/orders`}>▤ <span>{messages.orders}</span></Link>
        {hasAdminPermission(admin, "returns.manage") && <Link className="sidebar-link" href={`/${localeParam}/admin/returns`}>↩ <span>{ar ? "طلبات الإرجاع" : fr ? "Retours" : "Returns"}</span></Link>}
        <Link className="sidebar-link" href={`/${localeParam}/admin/shipping`}>⇢ <span>{ar ? "الشحن والكوبونات" : fr ? "Livraison et codes" : "Shipping and coupons"}</span></Link>
      </aside>
      <section className="admin-content">
        <header className="admin-topbar"><div><span className="eyebrow">{settings?.name ?? "souk"}</span><h1>{messages.orders}</h1></div><span className="product-total">{orders.length} {ar ? "طلب" : fr ? "commande(s)" : "orders"}</span></header>
        {orders.length === 0 ? (
          <section className="admin-panel"><div className="admin-empty"><h3>{ar ? "ستظهر الطلبات هنا عند استلام أول طلب." : fr ? "Les commandes apparaîtront ici après la première vente." : "Orders will appear here after your first sale."}</h3></div></section>
        ) : (
          <div className="admin-order-list">
            {orders.map((order) => (
              <article className="admin-order-card" key={order.id}>
                <div className="admin-order-heading"><div><strong>{order.orderNumber}</strong><small>{new Intl.DateTimeFormat(localeParam, { dateStyle: "medium", timeStyle: "short" }).format(order.createdAt)}</small></div><strong>{new Intl.NumberFormat(localeParam, { style: "currency", currency: order.currency }).format(Number(order.total))}</strong></div>
                <div className="admin-order-customer"><strong>{order.shippingName}</strong><a href={`mailto:${order.customer.email}`}>{order.customer.email}</a><span>{order.shippingPhone}</span><span>{order.city}, {order.governorate}</span></div>
                <div className="admin-order-items">{order.items.map((item, index) => <span key={`${order.id}-${index}`}>{item.productName} × {item.quantity}</span>)}</div>
                <OrderTrackingControl id={order.id} trackingNumber={order.trackingNumber} carrierId={order.shippingCarrierId} carriers={carriers} locale={localeParam} />
                <OrderNotesControl id={order.id} notes={order.internalNotes.map((note) => ({ ...note, createdAt: note.createdAt.toISOString() }))} locale={localeParam} />
                <div className="admin-order-footer"><span>{order.paymentMethod === "PAYMOB" ? "Paymob" : order.paymentMethod === "STRIPE" ? "Stripe" : ar ? "الدفع عند الاستلام" : fr ? "Paiement à la livraison" : "Cash on delivery"}</span><OrderStatusControl id={order.id} status={order.status} locale={localeParam} /></div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
