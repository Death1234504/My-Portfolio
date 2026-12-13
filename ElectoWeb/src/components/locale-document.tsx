"use client";

import { useEffect, type ReactNode } from "react";
import { localeDirection, type Locale } from "@/lib/locales";

export function LocaleDocument({
  children,
  locale,
}: {
  children: ReactNode;
  locale: Locale;
}) {
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = localeDirection(locale);
  }, [locale]);

  return children;
}
