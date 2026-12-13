import Link from "next/link";
import { notFound } from "next/navigation";
import { CustomerSignOut } from "@/components/customer-sign-out";
import { getCustomerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isLocale, localeDirection } from "@/lib/locales";
import { formatOrderStatus } from "@/lib/order-status";

export const dynamic = "force-dynamic";

export default async function CustomerAccountPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();
  const customer = await getCustomerSession();
  const ar = localeParam === "ar";
  const fr = localeParam === "fr";

  if (!customer) {
    return (
      <main className="account-page" lang={localeParam} dir={localeDirection(localeParam)}>
        <header className="checkout-header"><Link className="wordmark" href={`/${localeParam}`}>souk<span>.</span></Link></header>
        <section className="account-welcome">
          <span className="eyebrow">{ar ? "حسابك" : fr ? "Votre compte" : "Your account"}</span>
          <h1>{ar ? "تابع طلباتك وعناوينك." : fr ? "Retrouvez vos commandes et adresses." : "Your orders and addresses, all in one place."}</h1>
          <div className="account-actions">
            <Link className="button button-dark" href={`/${localeParam}/account/login`}>{ar ? "تسجيل الدخول" : fr ? "Se connecter" : "Sign in"}</Link>
            <Link className="button button-outline" href={`/${localeParam}/account/register`}>{ar ? "إنشاء حساب" : fr ? "Créer un compte" : "Create account"}</Link>
          </div>
        </section>
      </main>
    );
  }

  const [orders, addresses] = await Promise.all([
    prisma.order.findMany({
      where: { customerId: customer.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        orderNumber: true,
        status: true,
        total: true,
        currency: true,
        createdAt: true,
        items: { select: { quantity: true } },
      },
    }),
    prisma.customerAddress.findMany({
      where: { customerId: customer.id },
      orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
      select: { id: true, fullName: true, phone: true, addressLine1: true, city: true, governorate: true, isDefault: true },
    }),
  ]);
  const title = ar ? "حسابي" : fr ? "Mon compte" : "My account";

  return (
    <main className="account-page" lang={localeParam} dir={localeDirection(localeParam)}>
      <header className="checkout-header">
        <Link className="wordmark" href={`/${localeParam}`}>souk<span>.</span></Link>
        <div className="account-header-actions"><span>{customer.name}</span><CustomerSignOut locale={localeParam} label={ar ? "تسجيل الخروج" : fr ? "Déconnexion" : "Sign out"} /></div>
      </header>
      <div className="account-content">
        <span className="eyebrow">{ar ? "مرحباً بعودتك" : fr ? "Ravi de vous revoir" : "Welcome back"}</span>
        <h1>{title}</h1>
        <section className="account-section">
          <div className="panel-heading"><h2>{ar ? "طلباتي" : fr ? "Mes commandes" : "My orders"}</h2><Link className="text-link" href={`/${localeParam}`}>{ar ? "مواصلة التسوق" : fr ? "Continuer mes achats" : "Continue shopping"} ↗</Link></div>
          {orders.length === 0 ? (
            <div className="admin-empty"><p>{ar ? "لم تقم بأي طلب بعد." : fr ? "Vous n'avez pas encore passé de commande." : "You haven't placed an order yet."}</p></div>
          ) : (
            <div className="order-list">
              {orders.map((order) => (
                <Link className="account-order" href={`/${localeParam}/account/orders/${order.id}`} key={order.id}>
                  <div><strong>{order.orderNumber}</strong><small>{new Intl.DateTimeFormat(localeParam, { dateStyle: "medium" }).format(order.createdAt)}</small></div>
                  <span>{formatOrderStatus(order.status, localeParam)}</span>
                  <strong>{new Intl.NumberFormat(localeParam, { style: "currency", currency: order.currency }).format(Number(order.total))}</strong>
                </Link>
              ))}
            </div>
          )}
        </section>
        <section className="account-section">
          <div className="panel-heading"><h2>{ar ? "دفتر العناوين" : fr ? "Mes adresses" : "Address book"}</h2></div>
          {addresses.length === 0
            ? <p className="muted">{ar ? "سيُحفظ عنوانك عند أول طلب." : fr ? "Votre adresse sera enregistrée lors de votre première commande." : "Your address will be saved with your first order."}</p>
            : addresses.map((address) => <div className="saved-address" key={address.id}><strong>{address.fullName}{address.isDefault ? ` · ${ar ? "افتراضي" : fr ? "Par défaut" : "Default"}` : ""}</strong><span>{address.phone}</span><span>{address.addressLine1}, {address.city}, {address.governorate}</span></div>)}
        </section>
      </div>
    </main>
  );
}
