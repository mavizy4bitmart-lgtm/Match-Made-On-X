import { useLocale, useTranslations } from "next-intl";
import { SubmitButton } from "@/components/submit-button";
import { logOut } from "./actions";

export function LogOutButton() {
  const t = useTranslations("Auth");

  return (
    <form action={logOut}>
      <input type="hidden" name="locale" value={useLocale()} />
      <SubmitButton>{t("logOut")}</SubmitButton>
    </form>
  );
}
