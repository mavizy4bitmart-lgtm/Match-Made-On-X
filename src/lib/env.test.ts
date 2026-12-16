import { describe, expect, it } from "vitest";
import { parseEnv } from "@/lib/env";

const validUrl = "postgresql://user:password@localhost:5432/database";

describe("parseEnv", () => {
  it("returns the variables when they are valid", () => {
    expect(parseEnv({ DATABASE_URL: validUrl })).toEqual({
      DATABASE_URL: validUrl,
    });
  });

  it("names the variable that is missing", () => {
    expect(() => parseEnv({})).toThrow("DATABASE_URL is missing");
  });

  it("rejects a URL that isn't PostgreSQL, without revealing its value", () => {
    const wrongUrl = "mysql://user:hunter2@localhost:3306/database";

    expect(() => parseEnv({ DATABASE_URL: wrongUrl })).toThrow(
      "DATABASE_URL must be a PostgreSQL URL",
    );
    expect(() => parseEnv({ DATABASE_URL: wrongUrl })).not.toThrow("hunter2");
  });
});
