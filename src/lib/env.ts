import { z } from "zod";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "@/lib/auth/password-limits";

/** The value in .env.example. Anyone can read it there, so it is only safe on localhost. */
export const PLACEHOLDER_SECRET =
  "local-development-only-secret-never-use-this-anywhere-else";

export const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** Says "is missing" for an unset variable, and `message` for a wrong one. */
function missingOr(message: string) {
  return (issue: { input?: unknown }) =>
    issue.input === undefined ? "is missing" : message;
}

const envSchema = z
  .object({
    DATABASE_URL: z.url({
      protocol: /^postgres(ql)?$/,
      error: missingOr(
        "must be a PostgreSQL URL, like postgresql://user:password@host:5432/database",
      ),
    }),
    BETTER_AUTH_SECRET: z
      .string({ error: missingOr("must be text") })
      .min(32, { error: "must be at least 32 characters" }),
    BETTER_AUTH_URL: z.url({
      protocol: /^https?$/,
      error: missingOr(
        "must be the app's web address, like http://localhost:3000",
      ),
    }),
    EMAIL_TRANSPORT: z.enum(["console", "file"], {
      error: missingOr('must be "console" or "file"'),
    }),
  })
  .superRefine((env, ctx) => {
    const url = new URL(env.BETTER_AUTH_URL);
    if (LOCAL_HOSTNAMES.has(url.hostname)) {
      return;
    }

    if (url.protocol !== "https:") {
      ctx.addIssue({
        code: "custom",
        path: ["BETTER_AUTH_URL"],
        message: "must use https unless the app runs on localhost",
      });
    }
    if (env.BETTER_AUTH_SECRET === PLACEHOLDER_SECRET) {
      ctx.addIssue({
        code: "custom",
        path: ["BETTER_AUTH_SECRET"],
        message: "is still the public placeholder; generate a private one",
      });
    }
    // Both transports leave working login links in plain text on the server.
    // This checks the address, not NODE_ENV, because the browser tests use "file"
    // with a production build.
    ctx.addIssue({
      code: "custom",
      path: ["EMAIL_TRANSPORT"],
      message: `"${env.EMAIL_TRANSPORT}" only works on localhost; a real email service must be added before the app can run anywhere else`,
    });
  });

export type Env = z.infer<typeof envSchema>;

/** Throws an error naming each bad variable. Never includes secret values. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  return parseWith(envSchema, source);
}

const seedEnvSchema = z.object({
  SEED_DEMO_PASSWORD: z
    .string({ error: missingOr("must be text") })
    .min(PASSWORD_MIN_LENGTH, {
      error: `must be at least ${PASSWORD_MIN_LENGTH} characters`,
    })
    .max(PASSWORD_MAX_LENGTH, {
      error: `must be at most ${PASSWORD_MAX_LENGTH} characters`,
    }),
});

/**
 * For the demo data script only, so the app never needs a demo password. Demo
 * people, one with a known password, must never reach a database that real
 * people use, so this also refuses any address that isn't this computer.
 */
export function parseSeedEnv(
  source: Record<string, string | undefined>,
): z.infer<typeof seedEnvSchema> {
  const { DATABASE_URL, BETTER_AUTH_URL } = parseEnv(source);
  const database = new URL(DATABASE_URL);
  if (
    !LOCAL_HOSTNAMES.has(database.hostname) ||
    // PostgreSQL URLs can name a different server here, which would win.
    database.searchParams.has("host") ||
    !LOCAL_HOSTNAMES.has(new URL(BETTER_AUTH_URL).hostname)
  ) {
    throw new Error(
      "Demo data can only be used with a database and app on localhost",
    );
  }
  return parseWith(seedEnvSchema, source);
}

function parseWith<T>(
  schema: z.ZodType<T>,
  source: Record<string, string | undefined>,
): T {
  const result = schema.safeParse(source);

  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `  - ${issue.path.join(".")} ${issue.message}`,
    );
    throw new Error(
      [
        "Invalid environment variables:",
        ...problems,
        "Set them in .env (see .env.example), then try again.",
      ].join("\n"),
    );
  }

  return result.data;
}
