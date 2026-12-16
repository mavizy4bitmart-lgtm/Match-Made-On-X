import { z } from "zod";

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
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `  - ${issue.path.join(".")} ${issue.message}`,
    );
    throw new Error(
      [
        "Invalid environment variables:",
        ...problems,
        "Set them in .env (see .env.example), then start the app again.",
      ].join("\n"),
    );
  }

  return result.data;
}
