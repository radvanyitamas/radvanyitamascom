import type { APIRoute } from "astro";
import { createSupabaseServerClient } from "../../lib/supabaseServer";
import { buildContactNotificationEmail } from "../../lib/email/templates/contactNotificationEmail";

export const prerender = false;

const DEFAULT_TO_EMAIL = "radvanyi.tamas910105@gmail.com";
const DEFAULT_FROM_EMAIL =
  "Radványi Tamás weboldal <kapcsolat@radvanyitamas.hu>";

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const requestLog = new Map<string, number[]>();

function getEnv(name: string): string | undefined {
  const astroEnv = import.meta.env[name] as string | undefined;
  const processEnv = (globalThis as { process?: { env?: Record<string, string | undefined> } })
    .process?.env?.[name];

  return astroEnv || processEnv;
}

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function cleanSingleLine(value: unknown): string {
  return typeof value === "string"
    ? value.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim()
    : "";
}

function cleanMessage(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const recentRequests = (requestLog.get(key) ?? []).filter(
    (timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS,
  );

  if (recentRequests.length >= RATE_LIMIT_MAX_REQUESTS) {
    requestLog.set(key, recentRequests);
    return true;
  }

  recentRequests.push(now);
  requestLog.set(key, recentRequests);
  return false;
}

export const POST: APIRoute = async ({ request, clientAddress, cookies }) => {
  const origin = request.headers.get("origin");

  if (origin) {
    try {
      const originUrl = new URL(origin);
      const requestUrl = new URL(request.url);

      if (originUrl.host !== requestUrl.host) {
        return jsonResponse({ ok: false, error: "Érvénytelen kérés." }, 403);
      }
    } catch {
      return jsonResponse({ ok: false, error: "Érvénytelen kérés." }, 403);
    }
  }

  let body: Record<string, unknown>;

  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ ok: false, error: "Érvénytelen adatok." }, 400);
  }

  // Honeypot: ezt a rejtett mezőt ember nem tölti ki.
  if (cleanSingleLine(body.website)) {
    return jsonResponse({ ok: true });
  }

  const name = cleanSingleLine(body.name);
  const email = cleanSingleLine(body.email).toLowerCase();
  const message = cleanMessage(body.message);

  if (name.length < 2 || name.length > 100) {
    return jsonResponse(
      { ok: false, error: "Kérlek adj meg egy érvényes nevet." },
      400,
    );
  }

  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return jsonResponse(
      { ok: false, error: "Kérlek adj meg egy érvényes e-mail címet." },
      400,
    );
  }

  if (message.length < 3 || message.length > 5000) {
    return jsonResponse(
      { ok: false, error: "Az üzenet túl rövid vagy túl hosszú." },
      400,
    );
  }

  let ipAddress = "";

  try {
    ipAddress = clientAddress || "";
  } catch {
    ipAddress = "";
  }

  ipAddress ||=
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  if (isRateLimited(ipAddress)) {
    return jsonResponse(
      {
        ok: false,
        error: "Túl sok üzenet érkezett rövid idő alatt. Próbáld később.",
      },
      429,
    );
  }

  // Először Supabase-be mentjük, hogy az adminban is megjelenjen.
  // Ha a mentés hibázik, az e-mail értesítést akkor is elküldjük,
  // hogy a megkeresés ne vesszen el.
  try {
    const responseHeaders = new Headers();
    const supabase = createSupabaseServerClient(
      cookies,
      request.headers,
      responseHeaders,
    );

    const { error: insertError } = await supabase
      .from("contact_inquiries")
      .insert({
        name,
        email,
        message,
        status: "new",
        source: "contact_form",
      });

    if (insertError) {
      console.error(
        "Megkeresés mentése Supabase-be sikertelen:",
        insertError.message,
      );
    }
  } catch (error) {
    console.error("Megkeresés mentése Supabase-be sikertelen:", error);
  }

  const resendApiKey = getEnv("RESEND_API_KEY");
  const toEmail = getEnv("CONTACT_TO_EMAIL") || DEFAULT_TO_EMAIL;
  const fromEmail = getEnv("CONTACT_FROM_EMAIL") || DEFAULT_FROM_EMAIL;

  if (!resendApiKey) {
    console.error("Hiányzik a RESEND_API_KEY környezeti változó.");
    return jsonResponse(
      { ok: false, error: "Az üzenetküldés jelenleg nem elérhető." },
      500,
    );
  }

  const { subject, text, html } = buildContactNotificationEmail({
    name,
    email,
    message,
  });

  try {
    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: email,
        subject,
        text,
        html,
        tags: [{ name: "source", value: "contact_form" }],
      }),
    });

    if (!resendResponse.ok) {
      const errorText = await resendResponse.text();
      console.error(
        "Resend e-mail küldési hiba:",
        resendResponse.status,
        errorText,
      );

      return jsonResponse(
        { ok: false, error: "Az üzenetet most nem sikerült elküldeni." },
        502,
      );
    }

    return jsonResponse({ ok: true });
  } catch (error) {
    console.error("Resend e-mail küldési hiba:", error);

    return jsonResponse(
      { ok: false, error: "Az üzenetet most nem sikerült elküldeni." },
      502,
    );
  }
};
