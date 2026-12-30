import type { APIRoute } from "astro";
import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionValue,
  hasAdminPassword,
  verifyAdminCredentials,
} from "../../../lib/adminAuth";

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies }) => {
  if (!hasAdminPassword()) {
    return Response.json(
      { error: "Az admin belépés nincs konfigurálva a szerveren." },
      { status: 503 },
    );
  }

  let credentials: unknown;
  try {
    credentials = await request.json();
  } catch {
    return Response.json({ error: "Érvénytelen kérés." }, { status: 400 });
  }

  if (
    !credentials ||
    typeof credentials !== "object" ||
    Array.isArray(credentials) ||
    !verifyAdminCredentials(
      (credentials as Record<string, unknown>).email,
      (credentials as Record<string, unknown>).password,
    )
  ) {
    return Response.json(
      { error: "Hibás e-mail cím vagy jelszó." },
      { status: 401 },
    );
  }

  cookies.set(ADMIN_SESSION_COOKIE, createAdminSessionValue(), {
    httpOnly: true,
    secure: import.meta.env.PROD,
    sameSite: "strict",
    path: "/",
    maxAge: 8 * 60 * 60,
  });

  return Response.json({ success: true });
};
