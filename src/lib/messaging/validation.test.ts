import { describe, expect, it } from "vitest";
import messages from "../../../messages/en.json";
import {
  MESSAGE_ERRORS,
  MESSAGE_MAX_LENGTH,
  messageSchema,
  pageSchema,
  toMessageError,
} from "./validation";

function errorFor(value: unknown) {
  const result = messageSchema.safeParse(value);
  return result.success ? null : toMessageError(result.error);
}

describe("a message", () => {
  it.each([
    ["nothing", ""],
    ["only spaces and line breaks", " \n\t\r\n "],
    ["only invisible characters", "​‍⁠"],
    ["a missing field", null],
    ["a file", new Blob(["x"])],
  ])("can't be %s", (_what, value) => {
    expect(errorFor(value)).toBe("empty");
  });

  it("has a length limit that counts whole characters", () => {
    expect(errorFor("a".repeat(MESSAGE_MAX_LENGTH))).toBeNull();
    expect(errorFor("a".repeat(MESSAGE_MAX_LENGTH + 1))).toBe("tooLong");
    expect(errorFor("😀".repeat(MESSAGE_MAX_LENGTH))).toBeNull();
    expect(errorFor("😀".repeat(MESSAGE_MAX_LENGTH + 1))).toBe("tooLong");
  });

  it.each([
    ["a text-direction override", "safe‮txt"],
    ["a control character", "a\u0000b"],
  ])("can't contain %s", (_what, value) => {
    expect(errorFor(value)).toBe("invalid");
  });

  it.each(["مرحبا، كيف حالك؟", "क्षत्रिय नमस्ते", "می‌خواهم", "你好", "👨‍👩‍👧"])(
    "can be in any script: %s",
    (value) => {
      expect(messageSchema.parse(value)).toBe(value.normalize("NFC"));
    },
  );

  it("keeps line breaks but not the space around the text", () => {
    expect(messageSchema.parse("  One\r\n\r\nTwo  ")).toBe("One\n\nTwo");
  });

  it("has a translation for every error", () => {
    for (const code of MESSAGE_ERRORS) {
      expect(messages.Messaging.errors[code]).toBeTruthy();
    }
  });
});

describe("the page to load", () => {
  it("is newer than or older than a message number", () => {
    expect(pageSchema.parse({ after: "0" })).toEqual({ after: 0 });
    expect(pageSchema.parse({ before: "31" })).toEqual({ before: 31 });
  });

  it.each([
    {},
    { after: "x" },
    { after: "-1" },
    { after: "1.5" },
    { before: "99999999999" },
    { after: "1", before: "9" },
  ])("refuses %j", (input) => {
    expect(pageSchema.safeParse(input).success).toBe(false);
  });
});
