"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/locales";

type Category = { id: string; nameAr: string; nameEn: string; nameFr: string; products: number };

export function CategoryManager({
  locale,
  categories,
}: {
  locale: Locale;
  categories: Category[];
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pendingId, setPendingId] = useState("");
  const ar = locale === "ar";
  const fr = locale === "fr";

  async function save(event: FormEvent<HTMLFormElement>, id?: string) {
    event.preventDefault();
    setError("");
    setPendingId(id ?? "new");
    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch(id ? `/api/categories/${id}` : "/api/categories", {
        method: id ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(Object.fromEntries(formData.entries())),
      });
      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        throw new Error(result.error ?? "Unable to save category.");
      }
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save category.");
    } finally {
      setPendingId("");
    }
  }

  async function remove(category: Category) {
    const confirmed = window.confirm(
      ar ? "حذف الفئة؟ ستصبح المنتجات المرتبطة بها بلا فئة." :
      fr ? "Supprimer la catégorie ? Les produits associés deviendront sans catégorie." :
      "Delete this category? Products in it will become uncategorized.",
    );
    if (!confirmed) return;
    setPendingId(category.id);
    setError("");
    try {
      const response = await fetch(`/api/categories/${category.id}`, { method: "DELETE" });
      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        throw new Error(result.error ?? "Unable to delete category.");
      }
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to delete category.");
    } finally {
      setPendingId("");
    }
  }

  const names = [
    { key: "nameAr", label: "العربية" },
    { key: "nameEn", label: "English" },
    { key: "nameFr", label: "Français" },
  ];

  return (
    <div className="category-manager">
      <section className="admin-panel">
        <div className="panel-heading"><h2>{ar ? "إضافة فئة" : fr ? "Ajouter une catégorie" : "Add a category"}</h2></div>
        <form className="category-form" onSubmit={(event) => void save(event)}>
          {names.map(({ key, label }) => <label key={key}>{label}<input name={key} required maxLength={100} /></label>)}
          <button className="button button-dark" disabled={pendingId === "new"}>{pendingId === "new" ? "…" : ar ? "إضافة" : fr ? "Ajouter" : "Add category"}</button>
        </form>
      </section>
      {categories.map((category) => (
        <form className="category-row" key={category.id} onSubmit={(event) => void save(event, category.id)}>
          {names.map(({ key, label }) => <label key={key}><span className="sr-only">{label}</span><input name={key} required maxLength={100} defaultValue={category[key as keyof Category] as string} /></label>)}
          <span className="category-count">{category.products} {ar ? "منتج" : fr ? "produit(s)" : "products"}</span>
          <button className="text-button" type="submit" disabled={pendingId === category.id}>{pendingId === category.id ? "…" : ar ? "حفظ" : fr ? "Enregistrer" : "Save"}</button>
          <button className="text-button danger-link" type="button" disabled={pendingId === category.id} onClick={() => void remove(category)}>{ar ? "حذف" : fr ? "Supprimer" : "Delete"}</button>
        </form>
      ))}
      {categories.length === 0 && <p className="muted">{ar ? "لا توجد فئات بعد." : fr ? "Aucune catégorie pour le moment." : "No categories yet."}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
