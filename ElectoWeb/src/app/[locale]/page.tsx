import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { isLocale } from "@/lib/locales";
import { SetupWizard } from "@/components/setup-wizard";
import { Storefront } from "@/components/storefront";

export const dynamic = "force-dynamic";

export default async function StorePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();

  const settings = await prisma.shopSettings.findUnique({
    where: { id: "store" },
    select: { name: true, logoUrl: true, defaultLocale: true, currency: true },
  });
  if (!settings) return <SetupWizard locale={localeParam} />;

  if (settings.defaultLocale !== localeParam && localeParam === "ar") {
    redirect(`/${settings.defaultLocale}`);
  }

  const products = await prisma.product.findMany({
    where: { active: true },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      slug: true,
      nameAr: true,
      nameEn: true,
      nameFr: true,
      description: true,
      imageUrl: true,
      price: true,
      stock: true,
    },
  });
  return (
    <Storefront
      locale={localeParam}
      settings={settings}
      products={products.map((product) => ({
        ...product,
        slug: product.slug ?? product.id,
        price: product.price.toString(),
      }))}
    />
  );
}
