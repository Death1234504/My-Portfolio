import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CheckoutForm } from "@/components/checkout-form";
import { getCustomerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isLocale, localeDirection } from "@/lib/locales";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();
  const customer = await getCustomerSession();
  if (!customer) redirect(`/${localeParam}/account/login?next=checkout`);
  const address = await prisma.customerAddress.findFirst({
    where: { customerId: customer.id },
    orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
    select: {
      fullName: true,
      phone: true,
      addressLine1: true,
      addressLine2: true,
      city: true,
      governorate: true,
      postalCode: true,
    },
  });
  const title = localeParam === "ar" ? "إتمام الطلب" : localeParam === "fr" ? "Finaliser la commande" : "Checkout";

  return (
    <main className="checkout-page" lang={localeParam} dir={localeDirection(localeParam)}>
      <header className="checkout-header">
        <Link className="wordmark" href={`/${localeParam}`}>souk<span>.</span></Link>
        <Link className="back-link" href={`/${localeParam}/account`}>{customer.name} · {localeParam === "ar" ? "حسابي" : localeParam === "fr" ? "Mon compte" : "My account"}</Link>
      </header>
      <h1>{title}</h1>
      <CheckoutForm locale={localeParam} initialAddress={address} />
    </main>
  );
}
