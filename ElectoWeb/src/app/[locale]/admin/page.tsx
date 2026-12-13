import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { prisma } from "@/lib/db";
import { getMessages, isLocale, localeDirection, localizedProductName } from "@/lib/locales";
import { SignOutButton } from "@/components/sign-out-button";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();
  const admin = await getAdminSession();
  if (!admin) redirect(`/${localeParam}/admin/login`);
  if (!hasAdminPermission(admin, "reports.view")) {
    if (hasAdminPermission(admin, "orders.manage")) redirect(`/${localeParam}/admin/orders`);
    if (hasAdminPermission(admin, "products.manage")) redirect(`/${localeParam}/admin/products`);
    redirect(`/${localeParam}/admin/login`);
  }
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - 7);
  const [settings, products, todayOrders, weekOrders, weekSales, lowStockCount, lowStockProducts, bestSellers] = await Promise.all([
    prisma.shopSettings.findUnique({
      where: { id: "store" },
      select: { name: true, currency: true },
    }),
    prisma.product.findMany({ select: { price: true, stock: true } }),
    prisma.order.count({ where: { createdAt: { gte: todayStart } } }),
    prisma.order.count({ where: { createdAt: { gte: weekStart } } }),
    prisma.order.findMany({
      where: { createdAt: { gte: weekStart }, status: "DELIVERED" },
      select: { total: true, currency: true },
    }),
    prisma.product.count({ where: { active: true, stock: { lte: 5 } } }),
    prisma.product.findMany({
      where: { active: true, stock: { lte: 5 } },
      orderBy: { stock: "asc" },
      take: 8,
      select: { id: true, nameAr: true, nameEn: true, nameFr: true, stock: true },
    }),
    prisma.orderItem.findMany({
      where: { order: { createdAt: { gte: weekStart }, status: "DELIVERED" } },
      select: {
        productId: true,
        productName: true,
        quantity: true,
        product: { select: { nameAr: true, nameEn: true, nameFr: true } },
      },
    }),
  ]);
  const productCount = products.length;
  const inventoryValue = products.reduce(
    (total, product) => total + Number(product.price) * product.stock,
    0,
  );
  const bestSellerTotals = new Map<string, { name: string; quantity: number }>();
  for (const item of bestSellers) {
    const key = item.productId ?? item.productName;
    const name = item.product
      ? localizedProductName(item.product, localeParam)
      : item.productName;
    const current = bestSellerTotals.get(key);
    bestSellerTotals.set(key, { name, quantity: (current?.quantity ?? 0) + item.quantity });
  }
  const bestSeller = [...bestSellerTotals.values()].sort((left, right) => right.quantity - left.quantity)[0];
  const revenueByCurrency = new Map<string, number>();
  for (const order of weekSales) {
    revenueByCurrency.set(order.currency, (revenueByCurrency.get(order.currency) ?? 0) + Number(order.total));
  }
  const weeklyRevenue = [...revenueByCurrency.entries()]
    .map(([currency, total]) => new Intl.NumberFormat(localeParam, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(total))
    .join(" · ") || new Intl.NumberFormat(localeParam, { style: "currency", currency: settings?.currency ?? "EGP" }).format(0);
  const messages = getMessages(localeParam);
  const ar = localeParam === "ar";
  const fr = localeParam === "fr";

  return (
    <main className="admin-shell" lang={localeParam} dir={localeDirection(localeParam)}>
      <aside className="admin-sidebar">
        <Link className="wordmark" href={`/${localeParam}`}>{settings?.name ?? "souk"}<span>.</span></Link>
        <span className="sidebar-label">{messages.dashboard}</span>
        <Link className="sidebar-link active" href={`/${localeParam}/admin`}>◫ <span>{messages.dashboard}</span></Link>
        {hasAdminPermission(admin, "reports.view") && <Link className="sidebar-link" href={`/${localeParam}/admin/activity`}>◷ <span>{ar ? "سجل النشاط" : fr ? "Journal d’activité" : "Activity log"}</span></Link>}
        {hasAdminPermission(admin, "products.manage") && <Link className="sidebar-link" href={`/${localeParam}/admin/products`}>◇ <span>{messages.products}</span></Link>}
        {hasAdminPermission(admin, "products.manage") && <Link className="sidebar-link" href={`/${localeParam}/admin/categories`}>▦ <span>{ar ? "الفئات" : fr ? "Catégories" : "Categories"}</span></Link>}
        {hasAdminPermission(admin, "orders.manage") && <Link className="sidebar-link" href={`/${localeParam}/admin/orders`}>▤ <span>{messages.orders}</span></Link>}
        {hasAdminPermission(admin, "returns.manage") && <Link className="sidebar-link" href={`/${localeParam}/admin/returns`}>↩ <span>{ar ? "طلبات الإرجاع" : fr ? "Retours" : "Returns"}</span></Link>}
        {hasAdminPermission(admin, "shipping.manage") && hasAdminPermission(admin, "coupons.manage") && <Link className="sidebar-link" href={`/${localeParam}/admin/shipping`}>⇢ <span>{ar ? "الشحن والكوبونات" : fr ? "Livraison et codes" : "Shipping and coupons"}</span></Link>}
        {hasAdminPermission(admin, "settings.manage") && <Link className="sidebar-link" href={`/${localeParam}/admin/settings`}>⚙ <span>{ar ? "إعدادات المتجر" : fr ? "Paramètres" : "Store settings"}</span></Link>}
        <div className="sidebar-logout"><SignOutButton label={messages.signOut} locale={localeParam} /></div>
      </aside>
      <section className="admin-content">
        <header className="admin-topbar">
          <div><span className="eyebrow">{settings?.name ?? "souk"}</span><h1>{messages.dashboard}</h1></div>
          <div className="admin-user"><span className="avatar">{admin.name.charAt(0).toUpperCase()}</span><div><strong>{admin.name}</strong><small>{admin.email}</small></div></div>
        </header>
        <div className="stats-grid">
          <article className="stat-card"><span>{ar ? "طلبات اليوم" : fr ? "Commandes du jour" : "Today's orders"}</span><strong>{todayOrders}</strong><small>{ar ? `${weekOrders} خلال آخر ٧ أيام` : fr ? `${weekOrders} sur les 7 derniers jours` : `${weekOrders} in the last 7 days`}</small></article>
          <article className="stat-card"><span>{ar ? "مبيعات آخر ٧ أيام" : fr ? "Ventes · 7 jours" : "Sales · last 7 days"}</span><strong className="best-seller-name">{weeklyRevenue}</strong><small>{ar ? "الطلبات التي تم تسليمها" : fr ? "commandes livrées" : "delivered orders"}</small></article>
          <article className="stat-card"><span>{ar ? "مخزون منخفض" : fr ? "Stock faible" : "Low stock"}</span><strong>{lowStockCount}</strong><small>{ar ? "٥ قطع أو أقل" : fr ? "5 articles ou moins" : "5 units or fewer"}</small></article>
          <article className="stat-card"><span>{messages.productCount}</span><strong>{productCount}</strong><small>{ar ? "في الكتالوج" : fr ? "dans le catalogue" : "in your catalog"}</small></article>
          <article className="stat-card"><span>{messages.inventory}</span><strong>{new Intl.NumberFormat(localeParam, { style: "currency", currency: settings?.currency ?? "EGP" }).format(inventoryValue)}</strong><small>{ar ? "قيمة الكميات المتوفرة" : fr ? "valeur du stock disponible" : "value of available stock"}</small></article>
          <article className="stat-card"><span>{ar ? "الأكثر مبيعاً · ٧ أيام" : fr ? "Meilleure vente · 7 jours" : "Best seller · 7 days"}</span><strong className="best-seller-name">{bestSeller?.name ?? "—"}</strong><small>{bestSeller ? `${bestSeller.quantity} ${ar ? "قطعة" : fr ? "vendu(s)" : "sold"}` : ar ? "لا توجد مبيعات بعد" : fr ? "Aucune vente pour le moment" : "No sales yet"}</small></article>
        </div>
        <section className="admin-panel">
          <div className="panel-heading"><div><span className="eyebrow">{messages.products}</span><h2>{localeParam === "ar" ? "كتالوج المنتجات" : localeParam === "fr" ? "Catalogue produits" : "Product catalog"}</h2></div><Link className="button button-dark" href={`/${localeParam}/admin/products/new`}>{messages.addProduct}<span>+</span></Link></div>
          {productCount === 0 ? (
            <div className="admin-empty"><div className="empty-mark">✳</div><h3>{messages.noProducts}</h3><p>{messages.emptyBody}</p><Link className="text-link" href={`/${localeParam}/admin/products/new`}>{messages.addFirstProduct} ↗</Link></div>
          ) : (
            <p className="admin-success">{localeParam === "ar" ? `لديك ${productCount} منتج في الكتالوج.` : localeParam === "fr" ? `${productCount} produit(s) dans votre catalogue.` : `${productCount} product(s) in your catalog.`}</p>
          )}
        </section>
        <section className="admin-panel">
          <div className="panel-heading"><div><span className="eyebrow">{ar ? "تنبيهات المخزون" : fr ? "Alertes de stock" : "Inventory alerts"}</span><h2>{ar ? "منتجات قاربت على النفاد" : fr ? "Stock bientôt épuisé" : "Running low"}</h2></div><Link className="text-link" href={`/${localeParam}/admin/products`}>{messages.products} ↗</Link></div>
          {lowStockProducts.length === 0
            ? <p className="admin-success">{ar ? "لا توجد منتجات بمخزون منخفض." : fr ? "Aucun produit en stock faible." : "No products are running low."}</p>
            : <div className="low-stock-list">{lowStockProducts.map((product) => <Link href={`/${localeParam}/admin/products/${product.id}/edit`} key={product.id}><span>{localizedProductName(product, localeParam)}</span><strong>{product.stock} {ar ? "متبقي" : fr ? "restant(s)" : "left"}</strong></Link>)}</div>}
        </section>
      </section>
    </main>
  );
}
