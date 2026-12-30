import type { APIRoute } from "astro";
import { ADMIN_EMAIL } from "../../../lib/adminAuth";
import { createSupabaseServerClient } from "../../../lib/supabaseServer";

export const prerender = false;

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
  const archived = body.archived;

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

  if (typeof archived !== "boolean") {
    return jsonResponse({ ok: false, error: "Érvénytelen művelet." }, 400);
  }

  const { data, error } = await supabase
    .from("contact_inquiries")
    .update({
      archived_at: archived ? new Date().toISOString() : null,
    })
    .eq("id", inquiryId)
    .select("id, archived_at")
    .single();

  if (error || !data) {
    console.error("Megkeresés archiválása sikertelen:", error?.message);
    return jsonResponse(
      { ok: false, error: "Az archiválás nem sikerült." },
      500,
    );
  }

  return jsonResponse({ ok: true, archived: Boolean(data.archived_at) });
};
