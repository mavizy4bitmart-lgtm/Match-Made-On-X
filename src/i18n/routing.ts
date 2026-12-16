import { defineRouting } from "next-intl/routing";

// To add a language:
// 1. Add its code to `locales` below.
// 2. Add its text direction to `textDirection` (the type check fails until you do).
// 3. Copy messages/en.json to messages/<code>.json and translate the values.
export const routing = defineRouting({
  locales: ["en"],
  defaultLocale: "en",
  // English stays at `/`; every other language gets a prefix, such as `/fr`.
  localePrefix: "as-needed",
});

export type AppLocale = (typeof routing.locales)[number];

export const textDirection: Record<AppLocale, "ltr" | "rtl"> = {
  en: "ltr",
};
