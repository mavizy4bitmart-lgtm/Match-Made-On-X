"use client";

import { useTranslations } from "next-intl";
import { Fragment, useActionState } from "react";
import { ActionForm } from "@/components/action-form";
import { FormField } from "@/components/form-field";
import type { FormValues } from "@/lib/profile/form-values";
import type { ConsentSection, Option, Section } from "@/lib/profile/options";
import { saveSection } from "../../actions";
import { AboutFields } from "./about-fields";
import { BasicsFields } from "./basics-fields";
import { DealBreakerFields } from "./deal-breaker-fields";
import { FaithFields } from "./faith-fields";
import { FamilyFields } from "./family-fields";
import { PreferencesFields } from "./preferences-fields";
import { SeekingFields } from "./seeking-fields";

/** Names and lists that only the server can produce. Each section gets only those it needs. */
export interface SortedOptions {
  countries?: Option[];
  languages?: Option[];
  faiths?: Option[];
  /** The name of the region the person lives in, once they have given a country. */
  ownRegion?: string;
}

export interface SectionFieldsProps {
  options: SortedOptions;
  /** The answer to a field that takes one, or undefined. */
  one: (name: string) => string | undefined;
  /** The answers to a field that takes several. */
  many: (name: string) => string[];
  error: (name: string) => string | undefined;
}

const FIELDS: Record<
  Section,
  (props: SectionFieldsProps) => React.ReactElement
> = {
  basics: BasicsFields,
  seeking: SeekingFields,
  faith: FaithFields,
  family: FamilyFields,
  about: AboutFields,
  preferences: PreferencesFields,
  "deal-breakers": DealBreakerFields,
};

export function SectionForm({
  section,
  savedValues,
  options,
  consentGivenOn,
}: {
  section: Section;
  savedValues: FormValues;
  options: SortedOptions;
  /** When they agreed to the current wording. Without it, the form asks. */
  consentGivenOn?: string;
}) {
  const t = useTranslations("Profile");
  const [state, formAction] = useActionState(saveSection, {});
  const values = state.values ?? savedValues;
  const Fields = FIELDS[section];

  const one = (name: string) => {
    const value = values[name];
    return typeof value === "string" ? value : undefined;
  };
  const many = (name: string) => {
    const value = values[name];
    return Array.isArray(value) ? value : [];
  };
  const error = (name: string) => {
    const code = state.fieldErrors?.[name];
    return code && t(`fieldErrors.${code}`);
  };

  return (
    <ActionForm
      state={state}
      formAction={formAction}
      submitLabel={t("form.submit")}
    >
      <input type="hidden" name="section" value={section} />
      {/* React ignores changes to default values, so remount to refill the fields. */}
      <Fragment key={state.attempt}>
        <Fields options={options} one={one} many={many} error={error} />
        {(section === "seeking" || section === "faith") && (
          <Consent
            section={section}
            givenOn={consentGivenOn}
            ticked={one("consent") === "on"}
            error={error("consent")}
          />
        )}
      </Fragment>
    </ActionForm>
  );
}

function Consent({
  section,
  givenOn,
  ticked,
  error,
}: {
  section: ConsentSection;
  givenOn?: string;
  ticked: boolean;
  error?: string;
}) {
  const t = useTranslations("Profile.consent");

  // If they withdrew it in another tab, the server's error brings the box back.
  if (givenOn && !error) {
    return (
      <div className="field">
        <p>{t(`${section}.label`)}</p>
        <p className="hint">{t("given", { date: givenOn })}</p>
      </div>
    );
  }
  return (
    <FormField
      type="checkbox"
      name="consent"
      label={t(`${section}.label`)}
      hint={t(`${section}.hint`)}
      defaultChecked={ticked}
      error={error}
    />
  );
}
