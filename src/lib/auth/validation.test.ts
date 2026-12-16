import { describe, expect, it } from "vitest";
import {
  logInSchema,
  requestResetSchema,
  resetPasswordSchema,
  signUpSchema,
  toFieldErrors,
} from "@/lib/auth/validation";
import messages from "../../../messages/en.json";
import { FIELD_ERRORS } from "./validation";

const validSignUp = {
  email: "person@example.com",
  password: "a".repeat(12),
  dateOfBirth: "1990-05-20",
  terms: "on",
  locale: "en",
};

function signUpErrors(changes: Record<string, unknown>) {
  const result = signUpSchema.safeParse({ ...validSignUp, ...changes });
  return result.success ? {} : toFieldErrors(result.error);
}

describe("signUpSchema", () => {
  it("accepts valid input and reads the date as a calendar day", () => {
    expect(signUpSchema.parse(validSignUp).dateOfBirth).toEqual(
      new Date("1990-05-20T00:00:00Z"),
    );
  });

  it.each([
    [11, { password: "passwordTooShort" }],
    [12, {}],
    [128, {}],
    [129, { password: "passwordTooLong" }],
  ])("checks a password of %i characters", (length, expected) => {
    expect(signUpErrors({ password: "a".repeat(length) })).toEqual(expected);
  });

  it.each([
    "all lowercase words",
    "123456789012",
    "пароль длинный",
    "   spaces   ",
  ])("has no symbol, number, or script rules: %j", (password) => {
    expect(signUpErrors({ password })).toEqual({});
  });

  it("never trims or changes a password", () => {
    const password = "  Mixed Case  ";
    expect(signUpSchema.parse({ ...validSignUp, password }).password).toBe(
      password,
    );
  });

  it("trims and lowercases the email", () => {
    expect(
      signUpSchema.parse({ ...validSignUp, email: " Person@Example.COM " })
        .email,
    ).toBe("person@example.com");
  });

  it.each(["", "person", "person@", "@example.com", "a b@example.com"])(
    "rejects the email %j",
    (email) => {
      expect(signUpErrors({ email })).toEqual({ email: "emailInvalid" });
    },
  );

  it.each(["", "2007-02-29", "1899-12-31", "2999-01-01", "20/05/1990"])(
    "rejects the date of birth %j",
    (dateOfBirth) => {
      expect(signUpErrors({ dateOfBirth })).toEqual({
        dateOfBirth: "dateInvalid",
      });
    },
  );

  it.each([undefined, null, "", "off"])("requires the terms: %j", (terms) => {
    expect(signUpErrors({ terms })).toEqual({ terms: "termsRequired" });
  });

  it("rejects an unknown language", () => {
    expect(signUpErrors({ locale: "xx" })).toEqual({ locale: "invalid" });
  });

  it("reports every invalid field at once when the form is empty", () => {
    const result = signUpSchema.safeParse({});
    expect(result.success ? {} : toFieldErrors(result.error)).toEqual({
      email: "emailInvalid",
      password: "passwordTooShort",
      dateOfBirth: "dateInvalid",
      terms: "termsRequired",
      locale: "invalid",
    });
  });
});

describe("other schemas", () => {
  it("doesn't tell someone logging in that their password is too short", () => {
    const input = { email: "a@example.com", password: "short", locale: "en" };
    expect(logInSchema.safeParse(input).success).toBe(true);
  });

  it("rejects an empty or oversized login password", () => {
    const input = { email: "a@example.com", locale: "en" };
    expect(logInSchema.safeParse({ ...input, password: "" }).success).toBe(
      false,
    );
    expect(
      logInSchema.safeParse({ ...input, password: "a".repeat(129) }).success,
    ).toBe(false);
  });

  it("applies the new-password rules to a reset", () => {
    const input = { token: "token", locale: "en" };
    expect(
      resetPasswordSchema.safeParse({ ...input, password: "a".repeat(11) })
        .success,
    ).toBe(false);
    expect(
      resetPasswordSchema.safeParse({ ...input, password: "a".repeat(12) })
        .success,
    ).toBe(true);
  });

  it("requires a valid email to request a reset", () => {
    expect(
      requestResetSchema.safeParse({ email: "nope", locale: "en" }).success,
    ).toBe(false);
  });
});

it("has text for every field error", () => {
  expect(Object.keys(messages.Auth.fieldErrors).sort()).toEqual(
    [...FIELD_ERRORS].sort(),
  );
});
