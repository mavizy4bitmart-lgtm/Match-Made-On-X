import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { regionOf } from "@/lib/matching/regions";
import { CONSENT_VERSIONS } from "@/lib/profile/consent";
import { toFormValues } from "@/lib/profile/form-values";
import { type Option, OPTIONS, type Section } from "@/lib/profile/options";
import {
  namedOptions,
  namesOf,
  sortByLabel,
} from "@/lib/profile/places-and-languages";
import { getOwnProfile, type OwnProfile } from "@/lib/profile/profile";
import { sectionSchema } from "@/lib/profile/validation";
import { SectionForm, type SortedOptions } from "./section-form";
import { WithdrawForm } from "./withdraw-form";

type Params = Promise<{ section: string }>;

async function readSection(params: Params): Promise<Section> {
  const section = sectionSchema.safeParse((await params).section);
  return section.success ? section.data : notFound();
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const t = await getTranslations("Profile.sections");
  return { title: t(await readSection(params)) };
}

export default async function EditSectionPage({ params }: { params: Params }) {
  const section = await readSection(params);
  const profile = await getOwnProfile();
  const t = await getTranslations("Profile");
  const format = await getFormatter();
  const consent = consentFor(section, profile);

  return (
    <main>
      <h1>{t(`sections.${section}`)}</h1>
      <SectionForm
        section={section}
        savedValues={toFormValues(section, profile)}
        options={await sortedOptions(section, profile)}
        consentGivenOn={
          consent?.isCurrent
            ? format.dateTime(consent.givenAt, { dateStyle: "long" })
            : undefined
        }
      />
      {consent && <WithdrawForm section={consent.section} />}
      <p>
        <Link href="/profile">{t("form.back")}</Link>
      </p>
    </main>
  );
}

function consentFor(section: Section, profile: OwnProfile | null) {
  if (section !== "seeking" && section !== "faith") return null;
  const row = profile?.[section];
  return row
    ? {
        section,
        givenAt: row.consentedAt,
        isCurrent: row.consentVersion === CONSENT_VERSIONS[section],
      }
    : null;
}

/** What must be named or sorted on the server. Only what the section needs. */
async function sortedOptions(
  section: Section,
  profile: OwnProfile | null,
): Promise<SortedOptions> {
  const locale = await getLocale();
  switch (section) {
    case "basics":
    case "deal-breakers":
      return {
        countries: namedOptions("region", locale),
        languages: namedOptions("language", locale),
      };
    case "faith":
      return { faiths: await faithOptions(locale) };
    case "preferences":
      return {
        ownRegion: profile?.country
          ? namesOf("region", locale)(regionOf(profile.country))
          : undefined,
      };
    default:
      return {};
  }
}

/** Alphabetical, so no belief ranks above another. Only "Other" has a fixed place. */
async function faithOptions(locale: string): Promise<Option[]> {
  const t = await getTranslations("Profile.options.faith");
  const named = OPTIONS.faith
    .filter((value) => value !== "OTHER")
    .map((value) => ({ value, label: t(value) }));
  return [...sortByLabel(named, locale), { value: "OTHER", label: t("OTHER") }];
}
