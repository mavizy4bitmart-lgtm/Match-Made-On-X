"use client";

import { useTranslations } from "next-intl";
import { Fragment, useActionState } from "react";
import { ActionForm } from "@/components/action-form";
import { ChoiceGroup } from "@/components/choice-group";
import type { FormValues } from "@/lib/profile/form-values";
import { QUESTION_NAMES, STANDARDS } from "@/lib/readiness/options";
import { submitReadiness } from "../actions";
import { useOptionLabels } from "../use-option-labels";

export function QuestionsForm({ savedValues }: { savedValues: FormValues }) {
  const t = useTranslations("Readiness");
  const options = useOptionLabels();
  const [state, formAction] = useActionState(submitReadiness, {});
  const values = state.values ?? savedValues;

  return (
    <ActionForm
      state={state}
      formAction={formAction}
      submitLabel={t("form.submit")}
    >
      {/* React ignores changes to default values, so remount to refill the fields. */}
      <Fragment key={state.attempt}>
        {QUESTION_NAMES.map((question) => {
          const error = state.fieldErrors?.[question];
          return (
            <Fragment key={question}>
              {question === "acceptsStandards" && <Standards />}
              <ChoiceGroup
                type="radio"
                name={question}
                label={t(`questions.${question}`)}
                options={options[question]}
                required
                defaultValue={values[question]}
                error={error && t(`fieldErrors.${error}`)}
              />
            </Fragment>
          );
        })}
      </Fragment>
    </ActionForm>
  );
}

function Standards() {
  const t = useTranslations("Readiness");

  return (
    <section className="card" aria-labelledby="standards">
      <h2 id="standards">{t("standardsTitle")}</h2>
      <ul>
        {STANDARDS.map((standard) => (
          <li key={standard}>{t(`standards.${standard}`)}</li>
        ))}
      </ul>
    </section>
  );
}
