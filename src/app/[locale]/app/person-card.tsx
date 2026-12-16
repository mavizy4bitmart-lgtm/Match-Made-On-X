import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useId } from "react";
import type { PersonCard as Person } from "@/lib/matching/card";
import type { Reason } from "@/lib/matching/reasons";
import { namesOf } from "@/lib/profile/places-and-languages";

/** Only for Server Components: see `namedOptions`. */
export function PersonCard({
  person,
  reasons = [],
  children,
}: {
  person: Person;
  reasons?: Reason[];
  children?: ReactNode;
}) {
  const t = useTranslations("Matching");
  const tFaith = useTranslations("Profile.options.faith");
  const locale = useLocale();
  const headingId = useId();
  const language = namesOf("language", locale);
  const listLanguages = (codes: string[]) =>
    new Intl.ListFormat(locale).format(codes.map(language));
  const reasonText = (reason: Reason) =>
    reason.code === "sharedLanguages"
      ? t("reasons.sharedLanguages", {
          languages: listLanguages(reason.languages),
        })
      : t(`reasons.${reason.code}`);

  return (
    <li className="card" aria-labelledby={headingId}>
      <h2 id={headingId}>
        {t.rich("nameAndAge", {
          // People write their names in any script, whatever the page's language.
          name: () => <bdi>{person.displayName}</bdi>,
          age: person.age,
        })}
      </h2>
      <p className="muted">
        {t.rich("place", {
          city: () => <bdi>{person.city}</bdi>,
          country: namesOf("region", locale)(person.country),
        })}
      </p>
      {reasons.length > 0 && (
        <>
          <h3>{t("inCommon")}</h3>
          <ul>
            {reasons.map((reason) => (
              <li key={reason.code}>{reasonText(reason)}</li>
            ))}
          </ul>
        </>
      )}
      <dl>
        <div>
          <dt>{t("languages")}</dt>
          <dd>{listLanguages(person.languages)}</dd>
        </div>
        {person.faith && (
          <div>
            <dt>{t("faith")}</dt>
            <dd dir="auto">
              {person.faith.faithOther ?? tFaith(person.faith.faith)}
            </dd>
          </div>
        )}
        <div>
          <dt>{t("about")}</dt>
          <dd dir="auto" className="multiline">
            {person.aboutMe}
          </dd>
        </div>
      </dl>
      {children}
    </li>
  );
}
