"use client";

import { useLocale, useTranslations } from "next-intl";
import { unstable_rethrow } from "next/navigation";
import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { TextAreaField } from "@/components/text-area-field";
import { MESSAGE_MAX_LENGTH } from "@/lib/messaging/validation";
import { sendMessage } from "./actions";
import type { SendState } from "./form-state";

export function MessageForm({
  matchId,
  onSent,
  onClosed,
}: {
  matchId: string;
  onSent: () => void;
  onClosed: () => void;
}) {
  const t = useTranslations("Messaging");
  const [draft, setDraft] = useState("");
  const [state, formAction] = useActionState(send, {});

  async function send(previous: SendState, form: FormData): Promise<SendState> {
    try {
      const result = await sendMessage(previous, form);
      if (result.status === "sent") {
        // Keeps anything typed while the message was on its way.
        setDraft((current) => (current === form.get("body") ? "" : current));
        onSent();
      }
      if (result.status === "unavailable") onClosed();
      return result;
    } catch (error) {
      // Next.js reports redirects this way, such as to the login page.
      unstable_rethrow(error);
      return { status: "error", error: "failed" };
    }
  }

  return (
    <form action={formAction} noValidate className="composer">
      <input type="hidden" name="locale" value={useLocale()} />
      <input type="hidden" name="matchId" value={matchId} />
      <TextAreaField
        label={t("write")}
        name="body"
        rows={2}
        dir="auto"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        error={
          state.status === "error"
            ? t(`errors.${state.error}`, { max: MESSAGE_MAX_LENGTH })
            : undefined
        }
      />
      <SubmitButton>{t("send")}</SubmitButton>
    </form>
  );
}
