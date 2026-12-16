import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function HomePage() {
  const t = useTranslations("HomePage");

  return (
    <main>
      <h1>{t("title")}</h1>
      <p>
        <Link href="/sign-up">{t("signUp")}</Link>
      </p>
      <p>
        <Link href="/login">{t("logIn")}</Link>
      </p>
    </main>
  );
}
