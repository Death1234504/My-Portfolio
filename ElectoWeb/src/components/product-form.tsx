"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { getMessages, type Locale, localizedProductName } from "@/lib/locales";

type Category = { id: string; nameAr: string; nameEn: string; nameFr: string };
type ProductValues = {
  id: string;
  nameAr: string;
  nameEn: string;
  nameFr: string;
  description: string | null;
  price: string;
  stock: number;
  imageUrl: string | null;
  categoryId: string | null;
};

export function ProductForm({
  locale,
  product,
  categories,
}: {
  locale: Locale;
  product?: ProductValues;
  categories: Category[];
}) {
  const messages = getMessages(locale);
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const data = new FormData(event.currentTarget);
    const payload = Object.fromEntries(data.entries());
    try {
      const response = await fetch(product ? `/api/products/${product.id}` : "/api/products", {
        method: product ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        setError(result.error ?? "Unable to save product.");
        return;
      }
      router.push(`/${locale}/admin/products`);
      router.refresh();
    } catch {
      setError(locale === "ar" ? "تعذر الاتصال. حاول مرة أخرى." : "Could not connect. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="form-grid" onSubmit={submit}>
      <label>{messages.productName} · العربية<input name="nameAr" required maxLength={160} defaultValue={product?.nameAr ?? ""} /></label>
      <label>{messages.productName} · English<input name="nameEn" required maxLength={160} defaultValue={product?.nameEn ?? ""} /></label>
      <label>{messages.productName} · Français<input name="nameFr" required maxLength={160} defaultValue={product?.nameFr ?? ""} /></label>
      <label>{locale === "ar" ? "الوصف" : locale === "fr" ? "Description" : "Description"}<textarea name="description" rows={4} maxLength={5000} defaultValue={product?.description ?? ""} /></label>
      <label>{messages.price}<input name="price" type="number" min="0" step="0.01" required defaultValue={product?.price ?? ""} /></label>
      <label>{messages.stock}<input name="stock" type="number" min="0" step="1" defaultValue={product?.stock ?? 0} required /></label>
      <label>{messages.imageUrl}<input name="imageUrl" type="url" placeholder="https://" defaultValue={product?.imageUrl ?? ""} /></label>
      <label>{locale === "ar" ? "الفئة" : locale === "fr" ? "Catégorie" : "Category"}
        <select name="categoryId" defaultValue={product?.categoryId ?? ""}>
          <option value="">{locale === "ar" ? "بدون فئة" : locale === "fr" ? "Sans catégorie" : "Uncategorized"}</option>
          {categories.map((category) => <option value={category.id} key={category.id}>{localizedProductName(category, locale)}</option>)}
        </select>
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-dark button-wide" type="submit" disabled={pending}>
        {pending ? "…" : messages.saveProduct}<span aria-hidden="true">↗</span>
      </button>
    </form>
  );
}
