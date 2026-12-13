import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CustomerAuthForm } from "@/components/customer-auth-form";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { getCustomerSession } from "@/lib/auth";
import { isLocale, localeDirection } from "@/lib/locales";

export const dynamic = "force-dynamic";

export default async function CustomerLoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string }>;
}) {
  const { locale: localeParam } = await params;
  const { next } = await searchParams;
  if (!isLocale(localeParam)) notFound();
  if (await getCustomerSession()) redirect(next === "checkout" ? `/${localeParam}/checkout` : `/${localeParam}/account`);
  const heading = localeParam === "ar" ? "تسجيل دخول العميل" : localeParam === "fr" ? "Connexion client" : "Customer sign in";

  return (
    <main className="auth-shell" lang={localeParam} dir={localeDirection(localeParam)}>
      <header className="onboarding-top">
        <Link className="wordmark" href={`/${localeParam}`}>souk<span>.</span></Link>
        <LocaleSwitcher locale={localeParam} />
      </header>
      <section className="auth-card">
        <span className="eyebrow">{localeParam === "ar" ? "حسابك" : localeParam === "fr" ? "Votre compte" : "Your account"}</span>
        <h1>{heading}</h1>
        <CustomerAuthForm locale={localeParam} mode="login" nextPath={next === "checkout" ? "checkout" : undefined} />
      </section>
    </main>
  );
}
