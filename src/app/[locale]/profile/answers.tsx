import { type Messages, useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { Section } from "@/lib/profile/options";
import { namesOf } from "@/lib/profile/places-and-languages";
import type { OwnProfile } from "@/lib/profile/profile";

/** The saved answers of one section. Only for Server Components: see `namedOptions`. */
export function Answers({
  section,
  profile,
}: {
  section: Section;
  profile: OwnProfile | null;
}) {
  const t = useTranslations("Profile");
  const rows = useRows(section, profile);

  return (
    <dl>
      {rows.map(([field, answer]) => (
        <div key={field}>
          <dt>{t(`fields.${field}`)}</dt>
          {answer ? (
            // People write in any script, whatever the page's language.
            <dd dir="auto" className="multiline">
              {answer}
            </dd>
          ) : (
            <dd className="muted">{t("notAnswered")}</dd>
          )}
        </div>
      ))}
    </dl>
  );
}

type FieldName = keyof Messages["Profile"]["fields"];
type Row = [FieldName, ReactNode];

function useRows(section: Section, profile: OwnProfile | null): Row[] {
  const t = useTranslations("Profile.options");
  const tForm = useTranslations("Profile.form");
  const locale = useLocale();
  const country = namesOf("region", locale);
  const language = namesOf("language", locale);
  const list = (names: string[] | undefined) =>
    names?.length ? new Intl.ListFormat(locale).format(names) : null;
  const yesNo = (value: boolean | null | undefined) =>
    typeof value === "boolean" ? t(`yesNo.${value ? "YES" : "NO"}`) : null;

  const p = profile;
  const faith = p?.faith;
  switch (section) {
    case "basics":
      return [
        ["displayName", p?.displayName],
        ["gender", p?.gender && t(`gender.${p.gender}`)],
        ["country", p?.country && country(p.country)],
        ["city", p?.city],
        ["languages", list(p?.languages.map(language))],
      ];
    case "seeking":
      return [
        ["genders", list(p?.seeking?.genders.map((g) => t(`gender.${g}`)))],
      ];
    case "faith":
      return [
        [
          "faith",
          faith?.faithOther ?? (faith?.faith && t(`faith.${faith.faith}`)),
        ],
        [
          "importance",
          faith?.importance && t(`faithImportance.${faith.importance}`),
        ],
        [
          "acceptedFaiths",
          list(faith?.acceptedFaiths.map((f) => t(`faith.${f}`))),
        ],
        [
          "faithDisplayed",
          faith?.faith && yesNo(faith.displayConsentedAt !== null),
        ],
      ];
    case "family":
      return [
        [
          "relationshipHistory",
          p?.relationshipHistory &&
            t(`relationshipHistory.${p.relationshipHistory}`),
        ],
        ["hasChildren", yesNo(p?.hasChildren)],
        [
          "wantsChildren",
          p?.wantsChildren && t(`wantsChildren.${p.wantsChildren}`),
        ],
        [
          "willingToRelocate",
          p?.willingToRelocate && t(`willingToRelocate.${p.willingToRelocate}`),
        ],
      ];
    case "about":
      return [
        ["aboutMe", p?.aboutMe],
        ["lookingFor", p?.lookingFor],
        ["education", p?.education && t(`education.${p.education}`)],
        ["occupation", p?.occupation],
      ];
    case "preferences":
      return [
        ["ageMin", p?.ageMin],
        ["ageMax", p?.ageMax],
        ["searchArea", p?.searchArea && t(`searchArea.${p.searchArea}`)],
      ];
    case "deal-breakers":
      return dealBreakerRows();
  }

  /** Only the ones that are set: six lines of "Not answered" would look like a to-do list. */
  function dealBreakerRows(): Row[] {
    const mustHaveChildren = p?.acceptedHasChildren;
    const rows: Row[] = [
      ["acceptedCountries", list(p?.acceptedCountries.map(country))],
      ["acceptedLanguages", list(p?.acceptedLanguages.map(language))],
      [
        "acceptedRelationshipHistories",
        list(
          p?.acceptedRelationshipHistories.map((r) =>
            t(`relationshipHistory.${r}`),
          ),
        ),
      ],
      [
        "acceptedHasChildren",
        typeof mustHaveChildren === "boolean" &&
          tForm(mustHaveChildren ? "mustHaveChildren" : "mustNotHaveChildren"),
      ],
      [
        "acceptedWantsChildren",
        list(p?.acceptedWantsChildren.map((w) => t(`wantsChildren.${w}`))),
      ],
      [
        "acceptedWillingToRelocate",
        list(
          p?.acceptedWillingToRelocate.map((w) => t(`willingToRelocate.${w}`)),
        ),
      ],
    ];
    return rows.filter(([, answer]) => answer);
  }
}
