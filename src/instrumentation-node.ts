import { parseEnv } from "@/lib/env";

try {
  parseEnv(process.env);
} catch (error) {
  // Exit instead of rethrowing, so the message isn't buried in a framework stack trace.
  console.error(
    `\n${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exit(1);
}
