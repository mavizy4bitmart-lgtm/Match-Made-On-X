import { ChoiceGroup } from "@/components/choice-group";
import { FormField } from "@/components/form-field";
import { SelectField } from "@/components/select-field";
import { LIMITS } from "@/lib/profile/options";
import type { SectionFieldsProps } from "./section-form";
import { useFieldText } from "./use-field-text";

export function FaithFields({ options, one, many, error }: SectionFieldsProps) {
  const { t, optional, options: shared } = useFieldText();
  const preferNotToSay = { value: "", label: t("form.preferNotToSay") };

  return (
    <>
      <SelectField
        label={optional(t("fields.faith"))}
        name="faith"
        options={options.faiths ?? []}
        emptyLabel={preferNotToSay.label}
        defaultValue={one("faith")}
        error={error("faith")}
      />
      <FormField
        label={t("fields.faithOther")}
        hint={t("form.faithOtherHint", { max: LIMITS.faithOther })}
        name="faithOther"
        dir="auto"
        defaultValue={one("faithOther")}
        error={error("faithOther")}
      />
      <ChoiceGroup
        type="radio"
        label={optional(t("fields.importance"))}
        name="importance"
        options={[...shared.faithImportance, preferNotToSay]}
        defaultValue={one("importance") ?? ""}
        error={error("importance")}
      />
      <ChoiceGroup
        type="checkbox"
        label={optional(t("fields.acceptedFaiths"))}
        hint={t("form.acceptedFaithsHint")}
        name="acceptedFaiths"
        options={options.faiths ?? []}
        defaultValue={many("acceptedFaiths")}
        error={error("acceptedFaiths")}
      />
      <FormField
        type="checkbox"
        name="displayConsent"
        label={t("consent.faithDisplay.label")}
        hint={t("consent.faithDisplay.hint")}
        defaultChecked={one("displayConsent") === "on"}
        error={error("displayConsent")}
      />
    </>
  );
}
