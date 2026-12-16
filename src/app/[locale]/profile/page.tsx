import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getCompleteness } from "@/lib/profile/completeness";
import { SECTIONS } from "@/lib/profile/options";
import { getOwnProfile } from "@/lib/profile/profile";
import { LogOutButton } from "../(auth)/log-out-button";
import type { SearchParams } from "../(auth)/search-params";
import { Answers } from "./answers";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Profile");
  return { title: t("title") };
}

/** Where people land until their required answers are done, and edit them afterwards. */
export default async function ProfilePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const profile = await getOwnProfile();
  const { answered, total, isComplete, sections } = getCompleteness(profile);
  const { saved, withdrawn } = await searchParams;
  const t = await getTranslations("Profile");
  const progress = t("progress", { answered, total });

  return (
    <main>
      <h1>{t("title")}</h1>
      {saved === "1" && <p role="status">{t("saved")}</p>}
      {withdrawn === "1" && <p role="status">{t("withdrawn")}</p>}
      <p>{isComplete ? t("complete") : t("intro")}</p>
      <p>{t("visibility")}</p>
      <p id="progress">{progress}</p>
      <progress value={answered} max={total} aria-labelledby="progress" />
      {isComplete && (
        <p>
          <Link href="/app">{t("continue")}</Link>
        </p>
      )}

      {SECTIONS.map((section) => (
        <section
          key={section}
          className="card"
          aria-labelledby={`section-${section}`}
        >
          <div className="card-heading">
            <h2 id={`section-${section}`}>{t(`sections.${section}`)}</h2>
            <span className="muted">{t(`status.${sections[section]}`)}</span>
          </div>
          <Answers section={section} profile={profile} />
          <Link href={`/profile/edit/${section}`}>
            {t("edit", { section: t(`sections.${section}`) })}
          </Link>
        </section>
      ))}

      <LogOutButton />
      <p>
        <Link href="/delete-account">{t("deleteAccount")}</Link>
      </p>
    </main>
  );
}
