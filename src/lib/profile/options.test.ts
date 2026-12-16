import { describe, expect, it } from "vitest";
import messages from "../../../messages/en.json";
import { routing } from "@/i18n/routing";
import { OPTIONS, SECTIONS } from "./options";
import { namedOptions, sortByLabel } from "./places-and-languages";

describe("option text", () => {
  it.each(Object.entries(OPTIONS))("covers every %s code", (name, codes) => {
    const text: Record<string, object> = messages.Profile.options;
    expect(Object.keys(text[name]).sort()).toEqual([...codes].sort());
  });

  it("covers every section", () => {
    expect(Object.keys(messages.Profile.sections).sort()).toEqual(
      [...SECTIONS].sort(),
    );
  });
});

describe("country and language names", () => {
  it.each(
    routing.locales.flatMap((locale) => [
      ["region", locale] as const,
      ["language", locale] as const,
    ]),
  )("gives every %s its own name in %s", (type, locale) => {
    const labels = namedOptions(type, locale).map(({ label }) => label);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("sorts by the reader's alphabet", () => {
    const options = ["Zambia", "Åland", "Austria"].map((label) => ({
      value: label,
      label,
    }));
    const sorted = (locale: string) =>
      sortByLabel(options, locale).map(({ label }) => label);
    expect(sorted("en")).toEqual(["Åland", "Austria", "Zambia"]);
    expect(sorted("sv")).toEqual(["Austria", "Zambia", "Åland"]);
  });
});
