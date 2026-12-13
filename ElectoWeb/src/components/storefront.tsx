"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { LocaleSwitcher } from "@/components/locale-switcher";
import {
  getMessages,
  localeDirection,
  localizedProductName,
  type Locale,
} from "@/lib/locales";

type Product = {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  nameFr: string;
  description: string | null;
  imageUrl: string | null;
  price: string;
  stock: number;
};

type Settings = { name: string; logoUrl: string | null; currency: string };
type CartLine = { id: string; name: string; price: number; imageUrl: string | null; quantity: number };

export function Storefront({
  locale,
  settings,
  products,
}: {
  locale: Locale;
  settings: Settings;
  products: Product[];
}) {
  const messages = getMessages(locale);
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartReady, setCartReady] = useState(false);
  const direction = localeDirection(locale);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("souk-cart");
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setCart(parsed.filter(isCartLine));
        } else {
          window.localStorage.removeItem("souk-cart");
        }
      }
    } catch {
      window.localStorage.removeItem("souk-cart");
    }
    setCartReady(true);
  }, []);

  useEffect(() => {
    if (cartReady) window.localStorage.setItem("souk-cart", JSON.stringify(cart));
  }, [cart, cartReady]);

  const visibleProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (!normalizedQuery) return products;
    return products.filter((product) =>
      localizedProductName(product, locale).toLocaleLowerCase().includes(normalizedQuery),
    );
  }, [locale, products, query]);

  function addToCart(product: Product) {
    const name = localizedProductName(product, locale);
    setCart((current) => {
      const existing = current.find((line) => line.id === product.id);
      if (existing && existing.quantity >= product.stock) return current;
      if (existing) {
        return current.map((line) =>
          line.id === product.id ? { ...line, quantity: line.quantity + 1 } : line,
        );
      }
      return [...current, {
        id: product.id,
        name,
        price: Number(product.price),
        imageUrl: product.imageUrl,
        quantity: 1,
      }];
    });
    setCartOpen(true);
  }

  const itemCount = cart.reduce((total, line) => total + line.quantity, 0);
  const total = cart.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const formattedPrice = (price: number) =>
    new Intl.NumberFormat(locale, { style: "currency", currency: settings.currency }).format(price);

  return (
    <div className="store-shell" lang={locale} dir={direction}>
      <div className="announcement">{messages.announcement}</div>
      <header className="store-header">
        <Link className="wordmark" href={`/${locale}`} aria-label={settings.name}>
          {settings.logoUrl
            ? <Image className="store-logo" src={settings.logoUrl} alt={settings.name} width={150} height={42} unoptimized />
            : <>{settings.name}<span>.</span></>}
        </Link>
        <nav className="main-nav" aria-label={messages.collections}>
          <a href="#collection">{messages.collections}</a>
          <a href="#collection">{messages.newArrivals}</a>
        </nav>
        <div className="header-actions">
          <label className="search-box">
            <span className="sr-only">{messages.search}</span>
            <span aria-hidden="true">⌕</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={messages.search} />
          </label>
          <LocaleSwitcher locale={locale} />
          <Link className="icon-link account-link" href={`/${locale}/account`} aria-label={messages.account}>♙</Link>
          <button className="cart-trigger" onClick={() => setCartOpen(true)} aria-label={`${messages.cart}: ${itemCount}`}>
            {messages.cart}<span className="cart-count">{itemCount}</span>
          </button>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <span className="eyebrow">{messages.heroEyebrow}</span>
            <h1>{messages.heroTitle}</h1>
            <p>{messages.heroBody}</p>
            <a className="button button-dark" href="#collection">{messages.explore}<span aria-hidden="true">↗</span></a>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="art-sun" />
            <div className="art-arch"><div className="art-vase"><span /></div></div>
            <div className="art-caption">{settings.name}</div>
          </div>
        </section>

        <section className="collection-section" id="collection">
          <div className="section-heading">
            <div>
              <span className="eyebrow">{messages.newArrivals}</span>
              <h2>{messages.allProducts}</h2>
            </div>
            <span className="product-total">{String(visibleProducts.length).padStart(2, "0")} {locale === "ar" ? "منتج" : locale === "fr" ? "articles" : "items"}</span>
          </div>
          {visibleProducts.length === 0 ? (
            <div className="empty-products">
              <div className="empty-mark" aria-hidden="true">✳</div>
              <h3>{query ? (locale === "ar" ? "لا توجد نتائج مطابقة" : locale === "fr" ? "Aucun résultat" : "No results found") : messages.emptyTitle}</h3>
              <p>{query ? messages.search : messages.emptyBody}</p>
              {!query && <Link className="button button-outline" href={`/${locale}/admin/login`}>{messages.addFirstProduct}<span aria-hidden="true">↗</span></Link>}
            </div>
          ) : (
            <div className="product-grid">
              {visibleProducts.map((product) => (
                <article className="product-card" key={product.id}>
                  <div className="product-image">
                    <Link href={`/${locale}/products/${product.slug}`} aria-label={localizedProductName(product, locale)}>
                      {product.imageUrl
                        ? <Image src={product.imageUrl} alt={localizedProductName(product, locale)} fill sizes="(max-width: 640px) 50vw, 25vw" unoptimized loading="lazy" />
                        : <div className="product-image-placeholder" aria-hidden="true"><span>✳</span></div>}
                    </Link>
                    {product.stock <= 0 && <span className="stock-tag">{locale === "ar" ? "نفد المخزون" : locale === "fr" ? "Épuisé" : "Out of stock"}</span>}
                    <button className="quick-add" onClick={() => addToCart(product)} disabled={product.stock <= 0}>
                      {locale === "ar" ? "أضف للسلة +" : locale === "fr" ? "Ajouter +" : "Quick add +"}
                    </button>
                  </div>
                  <div className="product-meta">
                    <h3><Link href={`/${locale}/products/${product.slug}`}>{localizedProductName(product, locale)}</Link></h3>
                    <span>{formattedPrice(Number(product.price))}</span>
                  </div>
                  {product.description && <p className="product-description">{product.description}</p>}
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="store-footer">
        <Link className="wordmark" href={`/${locale}`}>{settings.name}<span>.</span></Link>
        <span>© {new Date().getFullYear()} {settings.name}</span>
        <Link href={`/${locale}/admin/login`}>{messages.admin}</Link>
      </footer>

      {cartOpen && (
        <div className="drawer-backdrop" onClick={() => setCartOpen(false)}>
          <aside className="cart-drawer" onClick={(event) => event.stopPropagation()} aria-label={messages.cart}>
            <div className="drawer-heading">
              <h2>{messages.cart}<span className="cart-count">{itemCount}</span></h2>
              <button className="close-button" onClick={() => setCartOpen(false)} aria-label="Close">×</button>
            </div>
            {cart.length === 0 ? (
              <div className="cart-empty">
                <p>{locale === "ar" ? "سلتك بانتظار شيء جميل." : locale === "fr" ? "Votre panier attend une belle trouvaille." : "Your bag is waiting for something lovely."}</p>
                <button className="button button-outline" onClick={() => setCartOpen(false)}>{messages.continueShopping}</button>
              </div>
            ) : (
              <>
                <div className="cart-lines">
                  {cart.map((line) => (
                    <div className="cart-line" key={line.id}>
                      {line.imageUrl ? <Image src={line.imageUrl} alt="" width={62} height={72} unoptimized /> : <div className="cart-thumb">✳</div>}
                      <div className="cart-line-info"><strong>{line.name}</strong><span>{line.quantity} × {formattedPrice(line.price)}</span></div>
                      <button className="text-button" onClick={() => setCart((current) => current.filter((entry) => entry.id !== line.id))}>{messages.remove}</button>
                    </div>
                  ))}
                </div>
                <div className="cart-total"><span>{messages.subtotal}</span><strong>{formattedPrice(total)}</strong></div>
                <Link className="button button-dark button-wide" href={`/${locale}/checkout`}>{messages.checkout}<span>{formattedPrice(total)}</span></Link>
                <p className="checkout-note">{locale === "ar" ? "اختر وسيلة الدفع المناسبة عند إتمام الطلب." : locale === "fr" ? "Choisissez votre moyen de paiement à la commande." : "Choose a payment method at checkout."}</p>
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

function isCartLine(value: unknown): value is CartLine {
  if (!value || typeof value !== "object") return false;
  const line = value as Partial<CartLine>;
  return (
    typeof line.id === "string" &&
    typeof line.name === "string" &&
    typeof line.price === "number" &&
    Number.isFinite(line.price) &&
    typeof line.quantity === "number" &&
    Number.isInteger(line.quantity) &&
    line.quantity > 0 &&
    (line.imageUrl === null || typeof line.imageUrl === "string")
  );
}
