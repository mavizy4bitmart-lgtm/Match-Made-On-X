import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { getPathname } from "@/i18n/navigation";
import { type AppLocale, routing } from "@/i18n/routing";
import { parseEnv } from "@/lib/env";
import { getEmailSender } from "./sender";

interface Recipient {
  email: string;
  locale: string;
}

type AuthEmail = "verifyEmail" | "accountExists" | "resetPassword";

export function sendVerifyEmail(to: Recipient, token: string): Promise<void> {
  return send("verifyEmail", to, "/verify-email", { token });
}

/** Sent when someone signs up with an email that already has an account. */
export function sendAccountExists(to: Recipient): Promise<void> {
  return send("accountExists", to, "/forgot-password");
}

export function sendResetPassword(to: Recipient, token: string): Promise<void> {
  return send("resetPassword", to, "/reset-password", { token });
}

async function send(
  email: AuthEmail,
  to: Recipient,
  pathname: string,
  query?: Record<string, string>,
): Promise<void> {
  // A saved language can later be removed from the app.
  const locale: AppLocale = hasLocale(routing.locales, to.locale)
    ? to.locale
    : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: "Email" });
  const path = getPathname({
    locale,
    href: query ? { pathname, query } : pathname,
  });
  const url = new URL(path, parseEnv(process.env).BETTER_AUTH_URL).href;

  await getEmailSender().send({
    to: to.email,
    subject: t(`${email}.subject`),
    text: t(`${email}.body`, { url }),
  });
}
