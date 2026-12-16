import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requireVerifiedUser } from "@/lib/auth/session";
import { LogOutButton } from "../(auth)/log-out-button";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("AppPage");
  return { title: t("title") };
}

export default async function AppPage() {
  await requireVerifiedUser();
  const t = await getTranslations("AppPage");

  return (
    <main>
      <h1>{t("title")}</h1>
      <p>{t("body")}</p>
      <LogOutButton />
    </main>
  );
}
