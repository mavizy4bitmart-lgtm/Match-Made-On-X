import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SignUpForm } from "./sign-up-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth.signUp");
  return { title: t("title") };
}

export default function SignUpPage() {
  const t = useTranslations("Auth.signUp");

  return (
    <main>
      <h1>{t("title")}</h1>
      <SignUpForm />
      <p>
        {t.rich("haveAccount", {
          link: (text) => <Link href="/login">{text}</Link>,
        })}
      </p>
    </main>
  );
}
