import { useLocale, useTranslations } from "next-intl";
import { SubmitButton } from "@/components/submit-button";
import type { ConsentSection } from "@/lib/profile/options";
import { withdraw } from "../../actions";

export function WithdrawForm({ section }: { section: ConsentSection }) {
  const t = useTranslations("Profile.consent");

  return (
    <section className="card" aria-labelledby="withdraw">
      <h2 id="withdraw">{t("withdrawTitle")}</h2>
      <p>{t(section === "faith" ? "withdrawFaith" : "withdrawSeeking")}</p>
      <form action={withdraw}>
        <input type="hidden" name="locale" value={useLocale()} />
        <input type="hidden" name="section" value={section} />
        <SubmitButton>{t("withdraw")}</SubmitButton>
      </form>
    </section>
  );
}
