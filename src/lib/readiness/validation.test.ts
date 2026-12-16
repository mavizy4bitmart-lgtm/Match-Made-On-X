import { describe, expect, it } from "vitest";
import messages from "../../../messages/en.json";
import { GATE_FAILURES } from "./gate";
import { QUESTION_NAMES, QUESTIONS, STANDARDS } from "./options";
import { passingAnswers } from "./test-answers";
import {
  readinessSchema,
  toReadinessFieldErrors,
  toReadinessFormValues,
} from "./validation";

const form = toReadinessFormValues(passingAnswers);

describe("answers sent by the form", () => {
  it("are read back unchanged", () => {
    const noes = {
      ...passingAnswers,
      readyForExclusivity: false,
      acceptsStandards: false,
    };
    expect(readinessSchema.parse(form)).toEqual(passingAnswers);
    expect(readinessSchema.parse(toReadinessFormValues(noes))).toEqual(noes);
  });

  it.each(
    QUESTION_NAMES.flatMap((question) =>
      [undefined, "", "MADE_UP", ["YES"]].map((answer) => ({
        question,
        answer,
      })),
    ),
  )("$question can't be $answer", ({ question, answer }) => {
    const { error } = readinessSchema.safeParse({
      ...form,
      [question]: answer,
    });
    expect(error && toReadinessFieldErrors(error)).toEqual({
      [question]: "choiceRequired",
    });
  });
});

describe("text", () => {
  const t = messages.Readiness;
  const keys = (text: object) => Object.keys(text).sort();

  it.each(Object.entries(QUESTIONS))("covers every %s code", (name, codes) => {
    const options: Record<string, object> = t.options;
    expect(keys(options[name])).toEqual([...codes].sort());
  });

  it("covers every question, reason, and standard", () => {
    expect(keys(t.questions)).toEqual(QUESTION_NAMES.toSorted());
    expect(keys(t.reasons)).toEqual([...GATE_FAILURES].sort());
    expect(keys(t.standards)).toEqual([...STANDARDS].sort());
  });
});
