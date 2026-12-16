import { getLocale } from "next-intl/server";
import { headers } from "next/headers";
import { cache } from "react";
import { redirect } from "@/i18n/navigation";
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
 * checking the route alone doesn't protect the data. For use in Server Components.
 */
export async function requireVerifiedUser() {
  const session = await getSession();
  if (!session) {
    return redirect({ href: "/login", locale: await getLocale() });
  }
  if (!session.user.emailVerified) {
    return redirect({ href: "/verify-required", locale: await getLocale() });
  }
  return session.user;
}
