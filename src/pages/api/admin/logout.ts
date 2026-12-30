import type { APIRoute } from "astro";
import { ADMIN_SESSION_COOKIE } from "../../../lib/adminAuth";

export const prerender = false;

export const POST: APIRoute = async ({ cookies }) => {
  cookies.delete(ADMIN_SESSION_COOKIE, { path: "/" });
  return Response.json({ success: true });
};
