"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { UnreadBadge } from "./unread";

export function MainNav() {
  const t = useTranslations("MainNav");
  const pathname = usePathname();
  const current = (href: string) => (pathname === href ? "page" : undefined);

  return (
    <nav className="main-nav" aria-label={t("label")}>
      <Link href="/app" aria-current={current("/app")}>
        {t("suggestions")}
      </Link>
      <Link href="/app/matches" aria-current={current("/app/matches")}>
        {t("matches")} <UnreadBadge />
      </Link>
      <Link href="/profile" aria-current={current("/profile")}>
        {t("profile")}
      </Link>
    </nav>
  );
}
