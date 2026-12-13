"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { localizedProductName, type Locale } from "@/lib/locales";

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

export function ProductDetail({
  product,
  related,
  locale,
  currency,
}: {
  product: Product;
  related: Product[];
  locale: Locale;
  currency: string;
}) {
  const [message, setMessage] = useState("");
  const ar = locale === "ar";
  const fr = locale === "fr";
  const price = new Intl.NumberFormat(locale, { style: "currency", currency }).format(Number(product.price));

  function addToCart() {
    const storageKey = "souk-cart";
    let lines: { id: string; name: string; price: number; imageUrl: string | null; quantity: number }[] = [];
    try {
      const stored: unknown = JSON.parse(window.localStorage.getItem(storageKey) ?? "[]");
      if (Array.isArray(stored)) {
        lines = stored.filter((entry): entry is typeof lines[number] => {
          if (!entry || typeof entry !== "object") return false;
          const value = entry as Record<string, unknown>;
          return typeof value.id === "string" && typeof value.name === "string" &&
            typeof value.price === "number" && typeof value.quantity === "number" &&
            Number.isInteger(value.quantity) && value.quantity > 0 &&
            (value.imageUrl === null || typeof value.imageUrl === "string");
        });
      }
    } catch {
      window.localStorage.removeItem(storageKey);
    }
    const current = lines.find((line) => line.id === product.id);
    if (current && current.quantity >= product.stock) {
      setMessage(ar ? "الكمية المتاحة أُضيفت بالفعل." : fr ? "La quantité disponible est déjà dans votre panier." : "Your bag already has the available quantity.");
      return;
    }
    if (current) current.quantity += 1;
    else lines.push({
      id: product.id,
      name: localizedProductName(product, locale),
      price: Number(product.price),
      imageUrl: product.imageUrl,
      quantity: 1,
    });
    window.localStorage.setItem(storageKey, JSON.stringify(lines));
    setMessage(ar ? "أُضيف المنتج إلى السلة." : fr ? "Produit ajouté au panier." : "Added to your bag.");
  }

  return (
    <main className="product-detail-page" lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <header className="checkout-header"><Link className="wordmark" href={`/${locale}`}>souk<span>.</span></Link><Link className="back-link" href={`/${locale}`}>← {ar ? "العودة للمتجر" : fr ? "Retour à la boutique" : "Back to store"}</Link></header>
      <div className="product-detail">
        <div className="detail-image">{product.imageUrl ? <Image src={product.imageUrl} alt={localizedProductName(product, locale)} width={1000} height={1200} unoptimized /> : <div className="product-image-placeholder">✳</div>}</div>
        <section className="detail-copy">
          <span className="eyebrow">{ar ? "اختيار المتجر" : fr ? "Sélection de la boutique" : "Store selection"}</span>
          <h1>{localizedProductName(product, locale)}</h1>
          <strong className="detail-price">{price}</strong>
          <p className="detail-stock">{product.stock > 0
            ? ar ? `متوفر · ${product.stock} قطعة` : fr ? `En stock · ${product.stock} disponible(s)` : `In stock · ${product.stock} available`
            : ar ? "غير متوفر حالياً" : fr ? "Actuellement indisponible" : "Currently unavailable"}</p>
          {product.description && <p className="detail-description">{product.description}</p>}
          <button className="button button-dark button-wide" onClick={addToCart} disabled={product.stock <= 0}>{ar ? "أضف إلى السلة" : fr ? "Ajouter au panier" : "Add to bag"}<span>{price}</span></button>
          {message && <p className="form-success" role="status">{message}</p>}
          <Link className="back-link" href={`/${locale}/account`}>{ar ? "حسابي وطلباتي" : fr ? "Mon compte et mes commandes" : "My account and orders"}</Link>
        </section>
      </div>
      {related.length > 0 && <section className="related-products"><h2>{ar ? "قد يعجبك أيضاً" : fr ? "Vous aimerez aussi" : "You may also like"}</h2><div className="related-grid">{related.map((item) => <Link className="related-card" href={`/${locale}/products/${item.slug}`} key={item.id}>{item.imageUrl ? <Image src={item.imageUrl} alt="" width={400} height={500} unoptimized /> : <div className="cart-thumb">✳</div>}<strong>{localizedProductName(item, locale)}</strong><span>{new Intl.NumberFormat(locale, { style: "currency", currency }).format(Number(item.price))}</span></Link>)}</div></section>}
    </main>
  );
}
