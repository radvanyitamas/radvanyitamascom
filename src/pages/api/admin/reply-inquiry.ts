import type { APIRoute } from "astro";
import { ADMIN_EMAIL } from "../../../lib/adminAuth";
import { createSupabaseServerClient } from "../../../lib/supabaseServer";
import {
  buildInquiryReplyEmail,
  buildPlainTextInquiryReplyEmail,
} from "../../../lib/email/templates/inquiryReplyEmail";

export const prerender = false;

const FROM_EMAIL = "Radványi Tamás <kapcsolat@radvanyitamas.hu>";

// A feladó és a válaszcím szándékosan azonos. Az iCloud szigorúbban
// kezeli, ha a válaszcím másik szolgáltatóhoz tartozik, például Gmailhez.
// A kapcsolat@radvanyitamas.hu címre érkező leveleket postafiókkal vagy
// átirányítással kell a Gmail fiókba juttatni.
const REPLY_TO_EMAIL = FROM_EMAIL;

const APPLE_EMAIL_DOMAINS = new Set(["icloud.com", "me.com", "mac.com"]);

function isAppleEmailAddress(email: string): boolean {
  const domain = email.trim().toLowerCase().split("@").pop() ?? "";
  return APPLE_EMAIL_DOMAINS.has(domain);
}

function getEnv(name: string): string | undefined {
  const astroEnv = import.meta.env[name] as string | undefined;
  const processEnv = (
    globalThis as { process?: { env?: Record<string, string | undefined> } }
  ).process?.env?.[name];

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

export const POST: APIRoute = async ({ request, cookies }) => {
  const origin = request.headers.get("origin");

  if (origin) {
    try {
      if (new URL(origin).host !== new URL(request.url).host) {
        return jsonResponse({ ok: false, error: "Érvénytelen kérés." }, 403);
      }
    } catch {
      return jsonResponse({ ok: false, error: "Érvénytelen kérés." }, 403);
    }
  }

  const responseHeaders = new Headers();
  const supabase = createSupabaseServerClient(
    cookies,
    request.headers,
    responseHeaders,
  );

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (
    userError ||
    user?.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase()
  ) {
    return jsonResponse({ ok: false, error: "Nincs jogosultságod." }, 401);
  }

  let body: Record<string, unknown>;

  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ ok: false, error: "Érvénytelen adatok." }, 400);
  }

  const inquiryId =
    typeof body.inquiryId === "string" ? body.inquiryId.trim() : "";
  const replyMessage =
    typeof body.message === "string" ? body.message.trim() : "";

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      inquiryId,
    )
  ) {
    return jsonResponse(
      { ok: false, error: "Érvénytelen megkeresés." },
      400,
    );
  }

  if (replyMessage.length < 1 || replyMessage.length > 10000) {
    return jsonResponse(
      { ok: false, error: "A válasz üres vagy túl hosszú." },
      400,
    );
  }

  const { data: inquiry, error: inquiryError } = await supabase
    .from("contact_inquiries")
    .select("id, name, email, message, status, created_at")
    .eq("id", inquiryId)
    .single();

  if (inquiryError || !inquiry) {
    console.error("Megkeresés betöltése sikertelen:", inquiryError?.message);
    return jsonResponse(
      { ok: false, error: "A megkeresés nem található." },
      404,
    );
  }

  const resendApiKey = getEnv("RESEND_API_KEY");

  if (!resendApiKey) {
    console.error("Hiányzik a RESEND_API_KEY környezeti változó.");
    return jsonResponse(
      { ok: false, error: "Az e-mail küldés jelenleg nem elérhető." },
      500,
    );
  }

  const usePlainTextEmail = isAppleEmailAddress(inquiry.email);
  const emailContent = usePlainTextEmail
    ? buildPlainTextInquiryReplyEmail({
        name: inquiry.name,
        message: replyMessage,
      })
    : buildInquiryReplyEmail({
        name: inquiry.name,
        message: replyMessage,
      });
  const { subject, text } = emailContent;
  const html = "html" in emailContent ? emailContent.html : undefined;

  let resendEmailId: string | null = null;

  try {
    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [inquiry.email],
        reply_to: [REPLY_TO_EMAIL],
        subject,
        text,
        ...(html ? { html } : {}),
        tags: [
          {
            name: "source",
            value: usePlainTextEmail
              ? "admin_reply_plain_text"
              : "admin_reply",
          },
        ],
      }),
    });

    const resendData = (await resendResponse.json().catch(() => null)) as {
      id?: string;
      message?: string;
    } | null;

    if (!resendResponse.ok) {
      console.error(
        "Resend válasz e-mail küldési hiba:",
        resendResponse.status,
        resendData,
      );
      return jsonResponse(
        { ok: false, error: "A választ nem sikerült elküldeni." },
        502,
      );
    }

    resendEmailId = resendData?.id ?? null;
  } catch (error) {
    console.error("Resend válasz e-mail küldési hiba:", error);
    return jsonResponse(
      { ok: false, error: "A választ nem sikerült elküldeni." },
      502,
    );
  }

  const now = new Date().toISOString();

  const { error: replyInsertError } = await supabase
    .from("contact_inquiry_replies")
    .insert({
      inquiry_id: inquiry.id,
      subject,
      message: replyMessage,
      resend_email_id: resendEmailId,
      sent_at: now,
    });

  if (replyInsertError) {
    console.error(
      "Válasz mentése Supabase-be sikertelen:",
      replyInsertError.message,
    );
  }

  const { error: updateError } = await supabase
    .from("contact_inquiries")
    .update({
      status: "processed",
      read_at: now,
      processed_at: now,
    })
    .eq("id", inquiry.id);

  if (updateError) {
    console.error(
      "Megkeresés feldolgozottra állítása sikertelen:",
      updateError.message,
    );
    return jsonResponse(
      {
        ok: false,
        error:
          "A válasz e-mail elment, de a státuszt nem sikerült frissíteni.",
      },
      500,
    );
  }

  return jsonResponse({ ok: true, status: "processed" });
};
