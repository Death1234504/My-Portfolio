import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { ProductAdminActions } from "@/components/product-admin-actions";
import { getAdminSession } from "@/lib/auth";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { prisma } from "@/lib/db";
import { getMessages, isLocale, localeDirection, localizedProductName } from "@/lib/locales";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: localeParam } = await params;
  if (!isLocale(localeParam)) notFound();
  const admin = await getAdminSession();
  if (!admin) redirect(`/${localeParam}/admin/login`);
  if (!hasAdminPermission(admin, "products.manage")) redirect(`/${localeParam}/admin`);
  const products = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      nameAr: true,
      nameEn: true,
      nameFr: true,
      price: true,
      stock: true,
      imageUrl: true,
      active: true,
    },
  });
  const settings = await prisma.shopSettings.findUnique({
    where: { id: "store" },
    select: { currency: true, name: true },
  });
  const messages = getMessages(localeParam);
  const ar = localeParam === "ar";
  const fr = localeParam === "fr";

  return (
    <main className="admin-shell" lang={localeParam} dir={localeDirection(localeParam)}>
      <aside className="admin-sidebar">
        <Link className="wordmark" href={`/${localeParam}`}>{settings?.name ?? "souk"}<span>.</span></Link>
        <Link className="sidebar-link" href={`/${localeParam}/admin`}>◫ <span>{messages.dashboard}</span></Link>
        <Link className="sidebar-link active" href={`/${localeParam}/admin/products`}>◇ <span>{messages.products}</span></Link>
        <Link className="sidebar-link" href={`/${localeParam}/admin/categories`}>▦ <span>{ar ? "الفئات" : fr ? "Catégories" : "Categories"}</span></Link>
        <Link className="sidebar-link" href={`/${localeParam}/admin/orders`}>▤ <span>{messages.orders}</span></Link>
      </aside>
      <section className="admin-content">
        <header className="admin-topbar"><div><span className="eyebrow">{messages.products}</span><h1>{ar ? "كتالوج المنتجات" : fr ? "Catalogue produits" : "Product catalog"}</h1></div><Link className="button button-dark" href={`/${localeParam}/admin/products/new`}>{messages.addProduct}<span>+</span></Link></header>
        {products.length === 0 ? (
          <section className="admin-panel"><div className="admin-empty"><h3>{messages.noProducts}</h3><Link className="text-link" href={`/${localeParam}/admin/products/new`}>{messages.addFirstProduct} ↗</Link></div></section>
        ) : (
          <div className="admin-product-list">
            {products.map((product) => (
              <article className={`admin-product-row${product.active ? "" : " product-inactive"}`} key={product.id}>
                {product.imageUrl ? <Image src={product.imageUrl} alt="" width={48} height={58} unoptimized /> : <div className="cart-thumb">✳</div>}
                <div className="admin-product-info"><Link href={`/${localeParam}/admin/products/${product.id}/edit`}><strong>{localizedProductName(product, localeParam)}</strong></Link><small>{new Intl.NumberFormat(localeParam, { style: "currency", currency: settings?.currency ?? "EGP" }).format(Number(product.price))} · {messages.stock}: {product.stock}</small></div>
                <span className={`product-state ${product.active ? "state-active" : "state-inactive"}`}>{product.active ? ar ? "ظاهر" : fr ? "En ligne" : "Active" : ar ? "مخفي" : fr ? "Masqué" : "Hidden"}</span>
                <Link className="text-button" href={`/${localeParam}/admin/products/${product.id}/edit`}>{ar ? "تعديل" : fr ? "Modifier" : "Edit"}</Link>
                <ProductAdminActions id={product.id} active={product.active} locale={localeParam} />
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
