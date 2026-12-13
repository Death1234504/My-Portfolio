import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/product-detail";
import { prisma } from "@/lib/db";
import { isLocale } from "@/lib/locales";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: localeParam, slug } = await params;
  if (!isLocale(localeParam)) return {};
  const product = await prisma.product.findUnique({
    where: { slug },
    select: { nameAr: true, nameEn: true, nameFr: true, description: true, active: true },
  });
  if (!product || !product.active) return {};
  const title = localeParam === "ar" ? product.nameAr : localeParam === "fr" ? product.nameFr : product.nameEn;
  return { title, description: product.description ?? title };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: localeParam, slug } = await params;
  if (!isLocale(localeParam)) notFound();
  const product = await prisma.product.findFirst({
    where: { active: true, OR: [{ slug }, { id: slug }] },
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
      categoryId: true,
    },
  });
  if (!product) notFound();
  const [settings, related] = await Promise.all([
    prisma.shopSettings.findUnique({ where: { id: "store" }, select: { currency: true } }),
    product.categoryId
      ? prisma.product.findMany({
          where: { active: true, categoryId: product.categoryId, id: { not: product.id } },
          take: 4,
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
        })
      : Promise.resolve([]),
  ]);
  return (
    <ProductDetail
      locale={localeParam}
      currency={settings?.currency ?? "EGP"}
      product={{ ...product, slug: product.slug ?? product.id, price: product.price.toString() }}
      related={related.map((item) => ({ ...item, slug: item.slug ?? item.id, price: item.price.toString() }))}
    />
  );
}
