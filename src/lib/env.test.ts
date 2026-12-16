import { describe, expect, it } from "vitest";
import { parseEnv, PLACEHOLDER_SECRET } from "@/lib/env";

const local = {
  DATABASE_URL: "postgresql://user:password@localhost:5432/database",
  BETTER_AUTH_SECRET: PLACEHOLDER_SECRET,
  BETTER_AUTH_URL: "http://localhost:3000",
  EMAIL_TRANSPORT: "console",
};

describe("parseEnv", () => {
  it("returns the variables when they are valid", () => {
    expect(parseEnv(local)).toEqual(local);
  });

  it.each(Object.keys(local))("names %s when it is missing", (name) => {
    expect(() => parseEnv({ ...local, [name]: undefined })).toThrow(
      `${name} is missing`,
    );
  });

  it("rejects a URL that isn't PostgreSQL, without revealing its value", () => {
    const env = {
      ...local,
      DATABASE_URL: "mysql://user:hunter2@localhost:3306/database",
    };

    expect(() => parseEnv(env)).toThrow(
      "DATABASE_URL must be a PostgreSQL URL",
    );
    expect(() => parseEnv(env)).not.toThrow("hunter2");
  });

  it("rejects a short secret, without revealing its value", () => {
    const env = { ...local, BETTER_AUTH_SECRET: "hunter2" };

    expect(() => parseEnv(env)).toThrow(
      "BETTER_AUTH_SECRET must be at least 32 characters",
    );
    expect(() => parseEnv(env)).not.toThrow("hunter2");
  });
});

describe("parseEnv outside localhost", () => {
  const deployed = {
    ...local,
    BETTER_AUTH_SECRET: "a-private-secret-that-is-long-enough-to-pass",
    BETTER_AUTH_URL: "https://matchmadeonx.example",
  };

  it.each(["console", "file"])(
    "refuses the %s email transport, whatever NODE_ENV says",
    (EMAIL_TRANSPORT) => {
      for (const NODE_ENV of ["production", "development", "test"]) {
        expect(() =>
          parseEnv({ ...deployed, EMAIL_TRANSPORT, NODE_ENV }),
        ).toThrow("only works on localhost");
      }
    },
  );

  it.each([
    "https://localhost.example.com",
    "https://example.com/localhost",
    "https://localhost@example.com",
  ])("isn't fooled by an address that resembles localhost: %s", (url) => {
    expect(() => parseEnv({ ...deployed, BETTER_AUTH_URL: url })).toThrow(
      "only works on localhost",
    );
  });

  it("refuses the placeholder secret", () => {
    expect(() =>
      parseEnv({ ...deployed, BETTER_AUTH_SECRET: PLACEHOLDER_SECRET }),
    ).toThrow("BETTER_AUTH_SECRET is still the public placeholder");
  });

  it("refuses an address without https", () => {
    expect(() =>
      parseEnv({ ...deployed, BETTER_AUTH_URL: "http://matchmadeonx.example" }),
    ).toThrow("BETTER_AUTH_URL must use https");
  });
});
