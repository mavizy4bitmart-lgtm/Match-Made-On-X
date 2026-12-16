import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  // Every path except API routes, Next.js internals, and files (paths with a dot).
  matcher: "/((?!api|_next|.*\\..*).*)",
};
