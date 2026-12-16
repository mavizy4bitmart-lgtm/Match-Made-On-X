"use server";

import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "@/i18n/navigation";
import { isAdult } from "@/lib/auth/age";
import { confirmEmailWithLink, getAuth } from "@/lib/auth/auth";
import { getSession } from "@/lib/auth/session";
import {
  confirmEmailSchema,
  deleteAccountSchema,
  localeSchema,
  logInSchema,
  requestResetSchema,
  resetPasswordSchema,
  signUpSchema,
  toFieldErrors,
} from "@/lib/auth/validation";
import { clientIp } from "@/lib/client-ip";
import { isAllowed } from "@/lib/rate-limit";
import type { FormState } from "./form-state";

// Every export here is a public endpoint: anyone can call it with any input.

const currentIp = async () => clientIp(await headers());

function textValue(form: FormData, name: string): string | undefined {
  const value = form.get(name);
  return typeof value === "string" ? value : undefined;
}

export async function signUp(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const values = {
    email: textValue(form, "email"),
    dateOfBirth: textValue(form, "dateOfBirth"),
    terms: form.get("terms") === "on",
  };
  const input = signUpSchema.safeParse(Object.fromEntries(form));
  if (!input.success) {
    return { fieldErrors: toFieldErrors(input.error), values };
  }
  const { email, password, dateOfBirth, locale } = input.data;

  // Before anything looks up the email, so this answer can't depend on it.
  if (!isAdult(dateOfBirth)) {
    return { formError: "underage", values };
  }
  if (!(await isAllowed("signUp", { ip: await currentIp(), email }))) {
    return { formError: "tooManyAttempts", values };
  }

  try {
    await getAuth().api.signUpEmail({
      // Better Auth requires a name. Ours is in the profile instead.
      body: { email, password, name: "", dateOfBirth, locale },
    });
  } catch (error) {
    if (!isAPIError(error)) throw error;
    return { formError: "unexpected", values };
  }
  return redirect({ href: "/check-email", locale });
}

export async function confirmEmail(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const input = confirmEmailSchema.safeParse(Object.fromEntries(form));
  if (!input.success) {
    return { formError: "linkInvalid" };
  }

  try {
    const confirmed = await confirmEmailWithLink(input.data.token);
    return confirmed ? { success: true } : { formError: "linkInvalid" };
  } catch (error) {
    if (!isAPIError(error)) throw error;
    return { formError: "linkInvalid" };
  }
}

export async function resendVerification(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const { locale } = localeSchema.parse(Object.fromEntries(form));
  const session = await getSession();
  if (!session) {
    return redirect({ href: "/login", locale });
  }
  if (session.user.emailVerified) {
    return redirect({ href: "/app", locale });
  }

  // The address comes from the session, so nobody can send email to someone else.
  const { email } = session.user;
  if (
    !(await isAllowed("resendVerification", { ip: await currentIp(), email }))
  ) {
    return { formError: "tooManyAttempts" };
  }

  await getAuth().api.sendVerificationEmail({
    body: { email },
    headers: await headers(),
  });
  return { success: true };
}

export async function logIn(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const values = { email: textValue(form, "email") };
  const input = logInSchema.safeParse(Object.fromEntries(form));
  if (!input.success) {
    return { fieldErrors: toFieldErrors(input.error), values };
  }
  const { email, password, locale } = input.data;

  if (!(await isAllowed("logIn", { ip: await currentIp(), email }))) {
    return { formError: "tooManyAttempts", values };
  }

  try {
    await getAuth().api.signInEmail({ body: { email, password } });
  } catch (error) {
    if (!isAPIError(error)) throw error;
    return {
      formError:
        error.status === "UNAUTHORIZED" ? "wrongCredentials" : "unexpected",
      values,
    };
  }
  // That page sends people with an unconfirmed email on to /verify-required.
  return redirect({ href: "/app", locale });
}

export async function logOut(form: FormData): Promise<void> {
  const { locale } = localeSchema.parse(Object.fromEntries(form));
  await getAuth().api.signOut({ headers: await headers() });
  redirect({ href: "/login", locale });
}

export async function requestPasswordReset(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const values = { email: textValue(form, "email") };
  const input = requestResetSchema.safeParse(Object.fromEntries(form));
  if (!input.success) {
    return { fieldErrors: toFieldErrors(input.error), values };
  }
  const { email } = input.data;

  if (!(await isAllowed("requestReset", { ip: await currentIp(), email }))) {
    return { formError: "tooManyAttempts", values };
  }

  await getAuth().api.requestPasswordReset({ body: { email } });
  return { success: true };
}

export async function resetPassword(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const input = resetPasswordSchema.safeParse(Object.fromEntries(form));
  if (!input.success) {
    const fieldErrors = toFieldErrors(input.error);
    return fieldErrors.token ? { formError: "linkInvalid" } : { fieldErrors };
  }
  const { token, password, locale } = input.data;

  if (!(await isAllowed("resetPassword", { ip: await currentIp() }))) {
    return { formError: "tooManyAttempts" };
  }

  try {
    await getAuth().api.resetPassword({
      body: { token, newPassword: password },
    });
  } catch (error) {
    if (!isAPIError(error)) throw error;
    return { formError: "linkInvalid" };
  }
  return redirect({
    href: { pathname: "/login", query: { passwordChanged: "1" } },
    locale,
  });
}

/** Deletes the logged-in person's account, and with it everything we store about them. */
export async function deleteAccount(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const { locale } = localeSchema.parse(Object.fromEntries(form));
  const session = await getSession();
  if (!session) {
    return redirect({ href: "/login", locale });
  }
  const input = deleteAccountSchema.safeParse(Object.fromEntries(form));
  if (!input.success) {
    return { fieldErrors: toFieldErrors(input.error) };
  }

  // Someone using another person's open session could otherwise guess passwords here.
  const { email } = session.user;
  if (!(await isAllowed("deleteAccount", { ip: await currentIp(), email }))) {
    return { formError: "tooManyAttempts" };
  }

  try {
    await getAuth().api.deleteUser({
      body: { password: input.data.password },
      headers: await headers(),
    });
  } catch (error) {
    if (!isAPIError(error)) throw error;
    return {
      formError:
        error.body?.code === "INVALID_PASSWORD"
          ? "wrongPassword"
          : "unexpected",
    };
  }
  return redirect({ href: "/account-deleted", locale });
}
