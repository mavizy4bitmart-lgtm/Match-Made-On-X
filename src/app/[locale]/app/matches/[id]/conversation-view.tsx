"use client";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { LocalDateTime } from "@/components/local-date-time";
import { Link } from "@/i18n/navigation";
import type { ShownMessage } from "@/lib/messaging/conversation";
import { MessageForm } from "./message-form";
import { useMessages } from "./use-messages";
import { useScrollPosition } from "./use-scroll-position";

interface ConversationProps {
  matchId: string;
  name: string;
  firstMessages: ShownMessage[];
  hasOlderMessages: boolean;
}

export function ConversationView(props: ConversationProps) {
  const [isClosed, setIsClosed] = useState(false);

  // Nothing of the conversation stays on the page once it is closed.
  return isClosed ? (
    <ClosedConversation />
  ) : (
    <OpenConversation {...props} onClosed={() => setIsClosed(true)} />
  );
}

function ClosedConversation() {
  const t = useTranslations("Messaging");

  return (
    <main>
      <h1>{t("title")}</h1>
      <p role="alert">{t("unavailable")}</p>
      <p>
        <Link href="/app/matches">{t("back")}</Link>
      </p>
    </main>
  );
}

function OpenConversation({
  matchId,
  name,
  firstMessages,
  hasOlderMessages,
  onClosed,
}: ConversationProps & { onClosed: () => void }) {
  const t = useTranslations("Messaging");
  const startRef = useRef<HTMLElement>(null);
  const { messages, hasOlder, newest, problem, checkForNew, showOlder } =
    useMessages({ matchId, firstMessages, hasOlderMessages, onClosed });
  useScrollPosition(messages);

  async function onShowOlder() {
    const isStart = await showOlder();
    // The button is about to disappear, and the keyboard's place with it.
    if (isStart) startRef.current?.focus({ preventScroll: true });
  }

  return (
    <main className="conversation">
      <div className="card-heading">
        <h1>
          <bdi>{name}</bdi>
        </h1>
        <Link href={`/app/matches/${matchId}/unmatch`}>
          {t("unmatch.link")}
        </Link>
      </div>
      <p>
        <Link href="/app/matches">{t("back")}</Link>
      </p>

      <section ref={startRef} tabIndex={-1} aria-label={t("messages")}>
        {hasOlder ? (
          <button type="button" className="secondary" onClick={onShowOlder}>
            {t("showOlder")}
          </button>
        ) : (
          <SafetyTip />
        )}
        <ol className="messages">
          {messages.map((message) => (
            <MessageItem key={message.number} message={message} name={name} />
          ))}
        </ol>
      </section>

      {/* Always on the page, because screen readers only announce changes to it. */}
      <div role="status" className="visually-hidden">
        {newest && (
          <p key={newest.number}>
            {t("announce", { name, message: newest.body })}
          </p>
        )}
      </div>
      <div role="alert">{problem && <p>{t(`problems.${problem}`)}</p>}</div>
      <MessageForm matchId={matchId} onSent={checkForNew} onClosed={onClosed} />
    </main>
  );
}

function SafetyTip() {
  const t = useTranslations("Messaging.safety");

  return (
    <aside className="card" aria-labelledby="safety">
      <h2 id="safety">{t("title")}</h2>
      <ul>
        <li>{t("money")}</li>
        <li>{t("public")}</li>
        <li>{t("inApp")}</li>
      </ul>
    </aside>
  );
}

function MessageItem({
  message: { isMine, body, sentAt },
  name,
}: {
  message: ShownMessage;
  name: string;
}) {
  const t = useTranslations("Messaging");

  return (
    <li className={isMine ? "message mine" : "message"}>
      <p className="visually-hidden">
        {isMine ? t("fromYou") : t("from", { name })}
      </p>
      {/* Plain text on purpose: a link someone sends shouldn't be one tap away. */}
      <p dir="auto" className="multiline">
        {body}
      </p>
      <p className="muted">
        <LocalDateTime iso={sentAt} />
      </p>
    </li>
  );
}
