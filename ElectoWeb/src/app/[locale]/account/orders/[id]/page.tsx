import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCustomerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isLocale, localeDirection } from "@/lib/locales";
import { formatOrderStatus } from "@/lib/order-status";
import { CustomerReturnForm } from "@/components/customer-return-form";

export const dynamic = "force-dynamic";

export default async function CustomerOrderPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale: localeParam, id } = await params;
  if (!isLocale(localeParam)) notFound();
  const customer = await getCustomerSession();
  if (!customer) redirect(`/${localeParam}/account/login`);
  const order = await prisma.order.findFirst({
    where: { id, customerId: customer.id },
    select: {
      orderNumber: true,
      status: true,
      subtotal: true,
      shippingCost: true,
      taxAmount: true,
      discountAmount: true,
      total: true,
      currency: true,
      createdAt: true,
      paymentMethod: true,
      paymentStatus: true,
      shippingName: true,
      shippingPhone: true,
      addressLine1: true,
      addressLine2: true,
      city: true,
      governorate: true,
      trackingNumber: true,
      shippedAt: true,
      deliveredAt: true,
      shippingCarrier: { select: { name: true, trackingUrlTemplate: true } },
      items: { select: { id: true, productName: true, unitPrice: true, quantity: true } },
      history: { orderBy: { createdAt: "asc" }, select: { toStatus: true, createdAt: true } },
      returns: { orderBy: { createdAt: "desc" }, select: { id: true, reason: true, status: true, createdAt: true } },
    },
  });
  if (!order) notFound();
  const ar = localeParam === "ar";
  const fr = localeParam === "fr";
  const paymentName = order.paymentMethod === "PAYMOB"
    ? "Paymob"
    : order.paymentMethod === "STRIPE"
      ? "Stripe"
      : ar ? "الدفع عند الاستلام" : fr ? "Paiement à la livraison" : "Cash on delivery";
  const paymentStatus = order.paymentStatus === "PAID"
    ? ar ? "تم الدفع" : fr ? "Payée" : "Paid"
    : order.paymentStatus === "FAILED"
      ? ar ? "فشل الدفع" : fr ? "Échec du paiement" : "Payment failed"
      : ar ? "قيد الانتظار" : fr ? "En attente" : "Pending";
  const formatMoney = (value: number) => new Intl.NumberFormat(localeParam, { style: "currency", currency: order.currency }).format(value);

  return (
    <main className="account-page" lang={localeParam} dir={localeDirection(localeParam)}>
      <header className="checkout-header"><Link className="wordmark" href={`/${localeParam}`}>souk<span>.</span></Link><Link className="back-link" href={`/${localeParam}/account`}>← {ar ? "حسابي" : fr ? "Mon compte" : "My account"}</Link></header>
      <section className="account-content">
        <span className="eyebrow">{ar ? "تم استلام طلبك" : fr ? "Commande reçue" : "Order received"}</span>
        <h1>{order.orderNumber}</h1>
        <p className="muted">{ar ? "حالة الطلب:" : fr ? "État de la commande :" : "Order status:"} {formatOrderStatus(order.status, localeParam)}</p>
        <div className="order-detail-grid">
          <section className="account-section">
            <h2>{ar ? "المنتجات" : fr ? "Articles" : "Items"}</h2>
            {order.items.map((item) => <div className="order-detail-item" key={item.id}><span>{item.productName} × {item.quantity}</span><strong>{formatMoney(Number(item.unitPrice) * item.quantity)}</strong></div>)}
            <div className="checkout-totals">
              <span>{ar ? "المنتجات" : fr ? "Articles" : "Items"}<b>{formatMoney(Number(order.subtotal))}</b></span>
              <span>{ar ? "الشحن" : fr ? "Livraison" : "Shipping"}<b>{order.shippingCost.eq(0) ? ar ? "مجاني" : fr ? "Offerte" : "Free" : formatMoney(Number(order.shippingCost))}</b></span>
              {order.discountAmount.gt(0) && <span>{ar ? "الخصم" : fr ? "Remise" : "Discount"}<b>−{formatMoney(Number(order.discountAmount))}</b></span>}
              {order.taxAmount.gt(0) && <span>{ar ? "الضريبة" : fr ? "Taxes" : "Tax"}<b>{formatMoney(Number(order.taxAmount))}</b></span>}
            </div>
            <div className="cart-total"><span>{ar ? "الإجمالي" : fr ? "Total" : "Total"}</span><strong>{formatMoney(Number(order.total))}</strong></div>
            <p className="checkout-note">{ar ? "طريقة الدفع" : fr ? "Mode de paiement" : "Payment method"}: {paymentName}<br />{ar ? "حالة الدفع" : fr ? "État du paiement" : "Payment status"}: {paymentStatus}</p>
          </section>
          <section className="account-section">
            <h2>{ar ? "عنوان التوصيل" : fr ? "Adresse de livraison" : "Delivery address"}</h2>
            <div className="saved-address"><strong>{order.shippingName}</strong><span>{order.shippingPhone}</span><span>{order.addressLine1}{order.addressLine2 ? `, ${order.addressLine2}` : ""}</span><span>{order.city}, {order.governorate}</span></div>
          </section>
        </div>
        <section className="account-section">
          <h2>{ar ? "تحديثات الطلب" : fr ? "Suivi de commande" : "Order updates"}</h2>
          <div className="saved-address">{order.history.map((entry, index) => <span key={`${entry.toStatus}-${index}`}>{formatOrderStatus(entry.toStatus, localeParam)} · {new Intl.DateTimeFormat(localeParam, { dateStyle: "medium", timeStyle: "short" }).format(entry.createdAt)}</span>)}</div>
        </section>
        {order.trackingNumber && (
          <section className="account-section">
            <h2>{ar ? "تتبع الشحنة" : fr ? "Suivi de livraison" : "Shipment tracking"}</h2>
            <div className="saved-address">
              <strong>{order.shippingCarrier?.name ?? (ar ? "شركة الشحن" : fr ? "Transporteur" : "Carrier")}</strong>
              <span>{order.trackingNumber}</span>
              {order.shippingCarrier?.trackingUrlTemplate && <a href={order.shippingCarrier.trackingUrlTemplate.replace("{tracking}", encodeURIComponent(order.trackingNumber))} target="_blank" rel="noreferrer">{ar ? "عرض حالة الشحنة" : fr ? "Voir le suivi" : "Track shipment"} ↗</a>}
            </div>
          </section>
        )}
        {order.returns.length > 0 && (
          <section className="account-section">
            <h2>{ar ? "طلبات الإرجاع" : fr ? "Demandes de retour" : "Return requests"}</h2>
            {order.returns.map((returnRequest) => <div className="saved-address" key={returnRequest.id}><strong>{returnStatusLabel(returnRequest.status, localeParam)}</strong><span>{returnRequest.reason}</span><small>{new Intl.DateTimeFormat(localeParam, { dateStyle: "medium", timeStyle: "short" }).format(returnRequest.createdAt)}</small></div>)}
          </section>
        )}
        {order.status === "DELIVERED" && (
          <CustomerReturnForm orderId={id} items={order.items.map(({ id: itemId, productName, quantity }) => ({ id: itemId, productName, quantity }))} locale={localeParam} />
        )}
        <Link className="button button-outline" href={`/${localeParam}/account`}>{ar ? "العودة إلى حسابي" : fr ? "Retour à mon compte" : "Back to my account"}</Link>
      </section>
    </main>
  );
}

function returnStatusLabel(status: string, locale: string): string {
  const labels: Record<string, Record<string, string>> = {
    REQUESTED: { ar: "قيد المراجعة", en: "Requested", fr: "Demandé" },
    APPROVED: { ar: "موافق عليه", en: "Approved", fr: "Approuvé" },
    REJECTED: { ar: "مرفوض", en: "Rejected", fr: "Refusé" },
    RECEIVED: { ar: "تم الاستلام", en: "Received", fr: "Reçu" },
    REFUNDED: { ar: "تم رد المبلغ", en: "Refunded", fr: "Remboursé" },
  };
  return labels[status]?.[locale] ?? status;
}
