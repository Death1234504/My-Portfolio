export async function readCategoryBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    return body && typeof body === "object" ? body as Record<string, unknown> : null;
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}

export function readCategoryNames(data: Record<string, unknown>) {
  const nameAr = typeof data.nameAr === "string" ? data.nameAr.trim() : "";
  const nameEn = typeof data.nameEn === "string" ? data.nameEn.trim() : "";
  const nameFr = typeof data.nameFr === "string" ? data.nameFr.trim() : "";
  if (!nameAr || !nameEn || !nameFr || [nameAr, nameEn, nameFr].some((name) => name.length > 100)) {
    return null;
  }
  return { nameAr, nameEn, nameFr };
}
