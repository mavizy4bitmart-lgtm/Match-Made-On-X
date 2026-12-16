import { ChoiceGroup } from "@/components/choice-group";
import { FormField } from "@/components/form-field";
import { MultiPicker } from "@/components/multi-picker";
import { SelectField } from "@/components/select-field";
import { LIMITS } from "@/lib/profile/options";
import type { SectionFieldsProps } from "./section-form";
import { useFieldText } from "./use-field-text";

export function BasicsFields({
  options,
  one,
  many,
  error,
}: SectionFieldsProps) {
  const { t, pickerText, options: shared } = useFieldText();

  return (
    <>
      <FormField
        label={t("fields.displayName")}
        hint={t("form.displayNameHint", { max: LIMITS.displayName })}
        name="displayName"
        autoComplete="nickname"
        dir="auto"
        required
        defaultValue={one("displayName")}
        error={error("displayName")}
      />
      <ChoiceGroup
        type="radio"
        label={t("fields.gender")}
        name="gender"
        options={shared.gender}
        required
        defaultValue={one("gender")}
        error={error("gender")}
      />
      <SelectField
        label={t("fields.country")}
        name="country"
        autoComplete="country"
        options={options.countries ?? []}
        emptyLabel={t("form.choose")}
        required
        defaultValue={one("country")}
        error={error("country")}
      />
      <FormField
        label={t("fields.city")}
        hint={t("form.cityHint", { max: LIMITS.city })}
        name="city"
        autoComplete="address-level2"
        dir="auto"
        required
        defaultValue={one("city")}
        error={error("city")}
      />
      <MultiPicker
        label={t("fields.languages")}
        hint={t("form.languagesHint", { max: LIMITS.languages })}
        name="languages"
        options={options.languages ?? []}
        defaultValue={many("languages")}
        text={pickerText(t("fields.languages"))}
        error={error("languages")}
      />
    </>
  );
}
