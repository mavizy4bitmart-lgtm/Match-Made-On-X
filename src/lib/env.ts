import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url({
    protocol: /^postgres(ql)?$/,
    error: (issue) =>
      issue.input === undefined
        ? "is missing"
        : "must be a PostgreSQL URL, like postgresql://user:password@host:5432/database",
  }),
});

export type Env = z.infer<typeof envSchema>;

/** Throws an error naming each bad variable. Never includes values, which may be secrets. */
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
