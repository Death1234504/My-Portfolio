import { notFound, redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { getAdminSession } from "@/lib/auth";
import { isLocale, localeDirection, getMessages } from "@/lib/locales";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();
  if (await getAdminSession()) redirect(`/${localeParam}/admin`);
  const messages = getMessages(localeParam);

  return (
    <main className="auth-shell" lang={localeParam} dir={localeDirection(localeParam)}>
      <header className="onboarding-top">
        <Link className="wordmark" href={`/${localeParam}`}>souk<span>.</span></Link>
        <LocaleSwitcher locale={localeParam} />
      </header>
      <section className="auth-card">
        <span className="eyebrow">{messages.admin}</span>
        <h1>{messages.loginTitle}</h1>
        <LoginForm locale={localeParam} />
        <Link className="back-link" href={`/${localeParam}`}>← {messages.backToStore}</Link>
      </section>
    </main>
  );
}
