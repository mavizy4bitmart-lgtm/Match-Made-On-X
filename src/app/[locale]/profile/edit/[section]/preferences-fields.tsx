import { ChoiceGroup } from "@/components/choice-group";
import { FormField } from "@/components/form-field";
import { MINIMUM_AGE } from "@/lib/auth/age";
import { LIMITS } from "@/lib/profile/options";
import type { SectionFieldsProps } from "./section-form";
import { useFieldText } from "./use-field-text";

const AGE_FIELDS = ["ageMin", "ageMax"] as const;

export function PreferencesFields({ options, one, error }: SectionFieldsProps) {
  const { t, options: shared } = useFieldText();

  return (
    <>
      <p>{t("form.preferencesIntro")}</p>
      {AGE_FIELDS.map((name) => (
        <FormField
          key={name}
          type="number"
          inputMode="numeric"
          label={t(`fields.${name}`)}
          hint={t("form.ageHint", { min: MINIMUM_AGE, max: LIMITS.oldestAge })}
          name={name}
          min={MINIMUM_AGE}
          max={LIMITS.oldestAge}
          required
          defaultValue={one(name)}
          error={error(name)}
        />
      ))}
      <ChoiceGroup
        type="radio"
        label={t("fields.searchArea")}
        hint={
          options.ownRegion
            ? t("form.searchAreaHintWithRegion", { region: options.ownRegion })
            : t("form.searchAreaHint")
        }
        name="searchArea"
        options={shared.searchArea}
        defaultValue={one("searchArea")}
        required
        error={error("searchArea")}
      />
    </>
  );
}
