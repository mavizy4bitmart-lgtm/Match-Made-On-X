import { getLocale } from "next-intl/server";
import { headers } from "next/headers";
import { cache } from "react";
import { redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getAuth } from "./auth";

/** The current session, read from the database at most once per request. */
export const getSession = cache(async () => {
  // First, because this is what tells Next.js not to prerender the page at build
  // time, when there are no settings or database.
  const requestHeaders = await headers();
  return getAuth().api.getSession({ headers: requestHeaders });
});

/**
 * Call this wherever protected data is loaded, not only in a page or layout:
 * checking the route alone doesn't protect the data.
 *
 * Server Actions must pass the language from their form, because they can't
 * read the page's.
 */
export async function requireVerifiedUser(locale?: AppLocale) {
  const session = await getSession();
  if (!session) {
    return redirect({ href: "/login", locale: locale ?? (await getLocale()) });
  }
  if (!session.user.emailVerified) {
    return redirect({
      href: "/verify-required",
      locale: locale ?? (await getLocale()),
    });
  }
  return session.user;
}
