import { ChoiceGroup } from "@/components/choice-group";
import { MultiPicker } from "@/components/multi-picker";
import { Link } from "@/i18n/navigation";
import { LIMITS } from "@/lib/profile/options";
import type { SectionFieldsProps } from "./section-form";
import { useFieldText } from "./use-field-text";

export function DealBreakerFields({
  options,
  one,
  many,
  error,
}: SectionFieldsProps) {
  const { t, pickerText, options: shared } = useFieldText();
  const max = LIMITS.acceptedPlacesOrLanguages;

  return (
    <>
      <p>{t("form.dealBreakersIntro")}</p>
      <p>
        {t.rich("form.faithElsewhere", {
          link: (text) => <Link href="/profile/edit/faith">{text}</Link>,
        })}
      </p>
      <MultiPicker
        label={t("fields.acceptedCountries")}
        hint={t("form.acceptedCountriesHint", { max })}
        name="acceptedCountries"
        options={options.countries ?? []}
        defaultValue={many("acceptedCountries")}
        text={pickerText(t("fields.acceptedCountries"))}
        error={error("acceptedCountries")}
      />
      <MultiPicker
        label={t("fields.acceptedLanguages")}
        hint={t("form.acceptedLanguagesHint", { max })}
        name="acceptedLanguages"
        options={options.languages ?? []}
        defaultValue={many("acceptedLanguages")}
        text={pickerText(t("fields.acceptedLanguages"))}
        error={error("acceptedLanguages")}
      />
      <ChoiceGroup
        type="checkbox"
        label={t("fields.acceptedRelationshipHistories")}
        name="acceptedRelationshipHistories"
        options={shared.relationshipHistory}
        defaultValue={many("acceptedRelationshipHistories")}
        error={error("acceptedRelationshipHistories")}
      />
      <ChoiceGroup
        type="radio"
        label={t("fields.acceptedHasChildren")}
        name="acceptedHasChildren"
        options={[
          { value: "", label: t("form.noPreference") },
          { value: "YES", label: t("form.mustHaveChildren") },
          { value: "NO", label: t("form.mustNotHaveChildren") },
        ]}
        defaultValue={one("acceptedHasChildren") ?? ""}
        error={error("acceptedHasChildren")}
      />
      <ChoiceGroup
        type="checkbox"
        label={t("fields.acceptedWantsChildren")}
        name="acceptedWantsChildren"
        options={shared.wantsChildren}
        defaultValue={many("acceptedWantsChildren")}
        error={error("acceptedWantsChildren")}
      />
      <ChoiceGroup
        type="checkbox"
        label={t("fields.acceptedWillingToRelocate")}
        name="acceptedWillingToRelocate"
        options={shared.willingToRelocate}
        defaultValue={many("acceptedWillingToRelocate")}
        error={error("acceptedWillingToRelocate")}
      />
    </>
  );
}
