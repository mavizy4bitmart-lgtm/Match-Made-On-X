import { describe, expect, it } from "vitest";
import { readForm, toFormValues } from "./form-values";
import { completeProfile } from "./test-profile";
import {
  basicsSchema,
  dealBreakersSchema,
  familySchema,
  preferencesSchema,
} from "./validation";

describe("readForm", () => {
  it("collects every choice of a multiple-choice field, without empty ones", () => {
    const form = new FormData();
    form.append("languages", "en");
    form.append("languages", "yo");
    form.append("languages", "");
    form.append("city", "Lagos");
    form.append("$ACTION_KEY", "added by React");
    expect(readForm(form)).toEqual({ languages: ["en", "yo"], city: "Lagos" });
  });
});

describe("toFormValues", () => {
  it("gives a form values that save as the same answers", () => {
    const basics = basicsSchema.parse(toFormValues("basics", completeProfile));
    const family = familySchema.parse(toFormValues("family", completeProfile));
    const preferences = preferencesSchema.parse(
      toFormValues("preferences", completeProfile),
    );
    const dealBreakers = dealBreakersSchema.parse(
      toFormValues("deal-breakers", {
        ...completeProfile,
        acceptedHasChildren: false,
      }),
    );
    expect(completeProfile).toMatchObject({
      ...basics,
      ...family,
      ...preferences,
    });
    expect(dealBreakers.acceptedHasChildren).toBe(false);
  });

  it("is empty before anything is saved", () => {
    expect(toFormValues("basics", null)).toEqual({});
  });
});
