import { ChoiceGroup } from "@/components/choice-group";
import type { SectionFieldsProps } from "./section-form";
import { useFieldText } from "./use-field-text";

export function SeekingFields({ many, error }: SectionFieldsProps) {
  const { t, options } = useFieldText();

  return (
    <ChoiceGroup
      type="checkbox"
      label={t("fields.genders")}
      hint={t("form.chooseAny")}
      name="genders"
      options={options.gender}
      defaultValue={many("genders")}
      error={error("genders")}
    />
  );
}
