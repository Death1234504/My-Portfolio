"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/locales";

type Note = { id: string; body: string; createdAt: string; actorAdmin: { name: string } | null };

export function OrderNotesControl({
  id,
  notes,
  locale,
}: {
  id: string;
  notes: Note[];
  locale: Locale;
}) {
  const router = useRouter();
  const ar = locale === "ar";
  const fr = locale === "fr";
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/orders/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ internalNote: note }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Unable to save note.");
      setNote("");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save note.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="order-notes">
      {notes.map((item) => (
        <p key={item.id}><strong>{item.actorAdmin?.name ?? (ar ? "موظف سابق" : fr ? "Ancien membre" : "Former staff")}</strong> · {new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "short" }).format(new Date(item.createdAt))}<br />{item.body}</p>
      ))}
      <form onSubmit={submit}>
        <input aria-label={ar ? "ملاحظة داخلية" : fr ? "Note interne" : "Internal note"} value={note} onChange={(event) => setNote(event.target.value)} maxLength={2000} placeholder={ar ? "أضف ملاحظة داخلية..." : fr ? "Ajouter une note interne..." : "Add an internal note..."} />
        <button type="submit" className="text-button" disabled={pending || !note.trim()}>{pending ? "…" : ar ? "حفظ" : fr ? "Enregistrer" : "Add note"}</button>
      </form>
      {error && <span className="form-error" role="alert">{error}</span>}
    </div>
  );
}
