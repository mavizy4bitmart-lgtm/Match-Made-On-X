import { FormField } from "@/components/form-field";
import { SelectField } from "@/components/select-field";
import { TextAreaField } from "@/components/text-area-field";
import { LIMITS } from "@/lib/profile/options";
import type { SectionFieldsProps } from "./section-form";
import { useFieldText } from "./use-field-text";

export function AboutFields({ one, error }: SectionFieldsProps) {
  const { t, optional, options } = useFieldText();

  return (
    <>
      <TextAreaField
        label={t("fields.aboutMe")}
        hint={t("form.aboutMeHint", { max: LIMITS.longText })}
        name="aboutMe"
        dir="auto"
        required
        defaultValue={one("aboutMe")}
        error={error("aboutMe")}
      />
      <TextAreaField
        label={t("fields.lookingFor")}
        hint={t("form.textHint", { max: LIMITS.longText })}
        name="lookingFor"
        dir="auto"
        required
        defaultValue={one("lookingFor")}
        error={error("lookingFor")}
      />
      <SelectField
        label={optional(t("fields.education"))}
        name="education"
        options={options.education}
        emptyLabel={t("form.noAnswer")}
        defaultValue={one("education")}
        error={error("education")}
      />
      <FormField
        label={optional(t("fields.occupation"))}
        hint={t("form.occupationHint", { max: LIMITS.occupation })}
        name="occupation"
        autoComplete="organization-title"
        dir="auto"
        defaultValue={one("occupation")}
        error={error("occupation")}
      />
    </>
  );
}
