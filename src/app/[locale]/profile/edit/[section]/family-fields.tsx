import { ChoiceGroup } from "@/components/choice-group";
import type { SectionFieldsProps } from "./section-form";
import { useFieldText } from "./use-field-text";

export function FamilyFields({ one, error }: SectionFieldsProps) {
  const { t, options } = useFieldText();

  return (
    <>
      <ChoiceGroup
        type="radio"
        label={t("fields.relationshipHistory")}
        hint={t("form.relationshipHistoryHint")}
        name="relationshipHistory"
        options={options.relationshipHistory}
        required
        defaultValue={one("relationshipHistory")}
        error={error("relationshipHistory")}
      />
      <ChoiceGroup
        type="radio"
        label={t("fields.hasChildren")}
        name="hasChildren"
        options={options.yesNo}
        required
        defaultValue={one("hasChildren")}
        error={error("hasChildren")}
      />
      <ChoiceGroup
        type="radio"
        label={t("fields.wantsChildren")}
        name="wantsChildren"
        options={options.wantsChildren}
        required
        defaultValue={one("wantsChildren")}
        error={error("wantsChildren")}
      />
      <ChoiceGroup
        type="radio"
        label={t("fields.willingToRelocate")}
        name="willingToRelocate"
        options={options.willingToRelocate}
        required
        defaultValue={one("willingToRelocate")}
        error={error("willingToRelocate")}
      />
    </>
  );
}
