import { NextResponse } from "next/server";
import { deleteAdminSession } from "@/lib/auth";
import { isLocale } from "@/lib/locales";
import { isSameOriginRequest } from "@/lib/request-security";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Invalid JSON request." }, { status: 400 });
    }
    throw error;
  }
  const locale =
    body && typeof body === "object" && "locale" in body && typeof body.locale === "string" && isLocale(body.locale)
      ? body.locale
      : "ar";
  await deleteAdminSession();
  return NextResponse.json({ redirectTo: `/${locale}/admin/login` });
}
