import { createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_EMAIL = "radvanyi.tamas910105@gmail.com";
export const ADMIN_SESSION_COOKIE = "radvanyitamas_admin";

const SESSION_DURATION_SECONDS = 8 * 60 * 60;

function getAdminPassword() {
  return import.meta.env.ADMIN_PASSWORD;
}

function signExpiry(expiresAt: string, password: string) {
  return createHmac("sha256", password)
    .update(`admin-session:${expiresAt}`)
    .digest("hex");
}

export function hasAdminPassword() {
  return Boolean(getAdminPassword());
}

export function verifyAdminCredentials(email: unknown, password: unknown) {
  const expectedPassword = getAdminPassword();
  if (
    !expectedPassword ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    email.trim().toLowerCase() !== ADMIN_EMAIL
  ) {
    return false;
  }

  const provided = Buffer.from(password);
  const expected = Buffer.from(expectedPassword);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

export function createAdminSessionValue() {
  const password = getAdminPassword();
  if (!password) throw new Error("ADMIN_PASSWORD is not configured.");

  const expiresAt = String(
    Math.floor(Date.now() / 1000) + SESSION_DURATION_SECONDS,
  );
  return `${expiresAt}.${signExpiry(expiresAt, password)}`;
}

export function isValidAdminSession(value?: string) {
  const password = getAdminPassword();
  if (!password || !value) return false;

  const [expiresAt, signature, extra] = value.split(".");
  if (!expiresAt || !signature || extra !== undefined || !/^\d+$/.test(expiresAt)) {
    return false;
  }

  const expiresAtNumber = Number(expiresAt);
  const now = Math.floor(Date.now() / 1000);
  if (
    !Number.isSafeInteger(expiresAtNumber) ||
    expiresAtNumber <= now ||
    expiresAtNumber > now + SESSION_DURATION_SECONDS
  ) {
    return false;
  }

  const expected = Buffer.from(signExpiry(expiresAt, password), "hex");
  const actual = Buffer.from(signature, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
