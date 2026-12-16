import type messages from "../messages/en.json";
import type { AppLocale } from "./i18n/routing";

// Makes an unknown translation key or language code a type error.
declare module "next-intl" {
  interface AppConfig {
    Locale: AppLocale;
    Messages: typeof messages;
  }
}
