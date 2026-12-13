import Link from "next/link";
import type { Locale } from "@/lib/locales";

const options: { code: Locale; label: string }[] = [
  { code: "ar", label: "العربية" },
  { code: "en", label: "EN" },
  { code: "fr", label: "FR" },
];

export function LocaleSwitcher({ locale }: { locale: Locale }) {
  return (
    <nav className="locale-switcher" aria-label="Language">
      {options.map((option) => (
        <Link
          href={`/${option.code}`}
          key={option.code}
          aria-current={locale === option.code ? "page" : undefined}
          className={locale === option.code ? "locale-active" : ""}
        >
          {option.label}
        </Link>
      ))}
    </nav>
  );
}
