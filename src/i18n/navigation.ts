import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

// Use these instead of Next.js's own versions: they keep people in their language.
export const { Link, redirect, getPathname, usePathname } =
  createNavigation(routing);
