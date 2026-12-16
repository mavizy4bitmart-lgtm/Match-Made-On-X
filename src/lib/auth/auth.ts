import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { after } from "next/server";
import { getDb } from "@/lib/db";
import {
  sendAccountExists,
  sendResetPassword,
  sendVerifyEmail,
} from "@/lib/email/auth-emails";
import { parseEnv } from "@/lib/env";
import { isAdult } from "./age";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "./password-limits";

const HOUR = 60 * 60;
const DAY = 24 * HOUR;
const VERIFY_LINK_SECONDS = 24 * HOUR;

/** Better Auth passes its own user type, without our extra fields. */
type UserWithLocale = { id: string; email: string; locale?: unknown };

const recipient = (user: UserWithLocale) => ({
  email: user.email,
  locale: String(user.locale),
});

// There is deliberately no /api/auth route. Better Auth's own endpoints would let
// people skip the validation and rate limits in our Server Actions.
function createAuth() {
  const env = parseEnv(process.env);

  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: prismaAdapter(getDb(), {
      provider: "postgresql",
      transaction: true,
    }),
    telemetry: { enabled: false },
    logger: {
      level: "error",
      // Better Auth's details can include emails and query values, so drop them.
      log: (_level, message) => console.error(`[auth] ${message}`),
    },

    emailAndPassword: {
      enabled: true,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      maxPasswordLength: PASSWORD_MAX_LENGTH,
      // Besides not logging in, this makes sign-up answer the same for registered emails.
      autoSignIn: false,
      onExistingUserSignUp: ({ user }) => sendAccountExists(recipient(user)),
      resetPasswordTokenExpiresIn: HOUR,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, token }) =>
        sendResetPassword(recipient(user), token),
      // Other reset links still in the person's inbox must stop working too.
      onPasswordReset: async ({ user }) => {
        await getDb().verification.deleteMany({ where: { value: user.id } });
      },
    },

    emailVerification: {
      sendOnSignUp: true,
      expiresIn: VERIFY_LINK_SECONDS,
      sendVerificationEmail: async ({ user, token }) => {
        await recordVerifyLink(user.id, token);
        await sendVerifyEmail(recipient(user), token);
      },
    },
    // Store hashes, so a leaked database doesn't contain working links.
    verification: { storeIdentifier: "hashed" },

    session: {
      expiresIn: 7 * DAY,
      disableSessionRefresh: true,
    },

    user: {
      additionalFields: {
        dateOfBirth: { type: "date", required: true, returned: false },
        termsAcceptedAt: {
          type: "date",
          required: true,
          input: false,
          returned: false,
          defaultValue: () => new Date(),
        },
        locale: { type: "string", required: true },
      },
      deleteUser: {
        enabled: true,
        // The database deletes everything linked to the user, but emailed links
        // only mention the user inside their value.
        beforeDelete: async ({ id }) => {
          await getDb().verification.deleteMany({
            where: { value: { in: [id, verifyLinkOwner(id)] } },
          });
        },
      },
    },

    databaseHooks: {
      user: {
        create: {
          // The sign-up action checks this first. Here it also covers any
          // other way of creating accounts we add later.
          before: async (user) => {
            if (
              !(user.dateOfBirth instanceof Date) ||
              !isAdult(user.dateOfBirth)
            ) {
              throw new APIError("BAD_REQUEST", { code: "UNDERAGE" });
            }
          },
        },
      },
      session: {
        create: {
          // Nothing uses these, so don't collect them.
          before: async (session) => ({
            data: { ...session, ipAddress: null, userAgent: null },
          }),
        },
      },
    },

    advanced: {
      // Send emails after responding. Waiting would make requests for registered
      // emails slower, which reveals that they exist.
      backgroundTasks: { handler: (promise) => after(promise) },
    },

    // Must stay last: it copies the cookies set by everything before it.
    plugins: [nextCookies()],
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

/** Created on first use, so builds don't need real settings. */
export function getAuth() {
  return (auth ??= createAuth());
}

const verifyLinkId = (token: string) => `verify-email:${token}`;
const verifyLinkOwner = (userId: string) => `verify-email:${userId}`;

// Better Auth's verification links are signed but not recorded, so it can't
// tell when one is used twice. We keep a record of each and delete it on use.
async function recordVerifyLink(userId: string, token: string): Promise<void> {
  const { internalAdapter } = await getAuth().$context;
  await internalAdapter.createVerificationValue({
    identifier: verifyLinkId(token),
    value: verifyLinkOwner(userId),
    expiresAt: new Date(Date.now() + VERIFY_LINK_SECONDS * 1000),
  });
}

/** Uses up a verification link. Returns false if it was expired, used, or never ours. */
export async function confirmEmailWithLink(token: string): Promise<boolean> {
  const { internalAdapter } = await getAuth().$context;
  const link = await internalAdapter.consumeVerificationValue(
    verifyLinkId(token),
  );
  if (!link) {
    return false;
  }

  await getAuth().api.verifyEmail({ query: { token } });
  // Older links sent to the same person have no further use.
  await getDb().verification.deleteMany({ where: { value: link.value } });
  return true;
}
