import { useTranslations } from "next-intl";
import { OPTIONS } from "@/lib/profile/options";

/** Text that several sections' fields share. */
export function useFieldText() {
  const t = useTranslations("Profile");

  return {
    t,
    optional: (label: string) => t("form.optional", { label }),
    pickerText: (label: string) => ({
      choose: t("form.choose"),
      add: t("form.add"),
      chosen: t("form.chosen", { label }),
      remove: (name: string) => t("form.remove", { name }),
      added: (name: string) => t("form.added", { name }),
      removed: (name: string) => t("form.removed", { name }),
    }),
    options: {
      gender: OPTIONS.gender.map((value) => ({
        value,
        label: t(`options.gender.${value}`),
      })),
      relationshipHistory: OPTIONS.relationshipHistory.map((value) => ({
        value,
        label: t(`options.relationshipHistory.${value}`),
      })),
      yesNo: OPTIONS.yesNo.map((value) => ({
        value,
        label: t(`options.yesNo.${value}`),
      })),
      wantsChildren: OPTIONS.wantsChildren.map((value) => ({
        value,
        label: t(`options.wantsChildren.${value}`),
      })),
      willingToRelocate: OPTIONS.willingToRelocate.map((value) => ({
        value,
        label: t(`options.willingToRelocate.${value}`),
      })),
      education: OPTIONS.education.map((value) => ({
        value,
        label: t(`options.education.${value}`),
      })),
      searchArea: OPTIONS.searchArea.map((value) => ({
        value,
        label: t(`options.searchArea.${value}`),
      })),
      faithImportance: OPTIONS.faithImportance.map((value) => ({
        value,
        label: t(`options.faithImportance.${value}`),
      })),
    },
  };
}
