import { createServerClient } from "@supabase/ssr";
import type { AstroCookies } from "astro";

const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Hiányzó Supabase konfiguráció a környezeti változókból.");
}

export function createSupabaseServerClient(
  cookies: AstroCookies,
  requestHeaders: Headers,
  responseHeaders: Headers,
) {
  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return (requestHeaders.get("cookie") ?? "")
          .split(";")
          .flatMap((cookie) => {
            const separator = cookie.indexOf("=");
            if (separator <= 0) return [];

            const name = cookie.slice(0, separator).trim();
            if (!name) return [];
            const encodedValue = cookie.slice(separator + 1).trim();
            try {
              return [{ name, value: decodeURIComponent(encodedValue) }];
            } catch (error) {
              if (error instanceof URIError) return [];
              throw error;
            }
          });
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookies.set(name, value, options);
        });
        Object.entries(headers).forEach(([name, value]) => {
          responseHeaders.set(name, value);
        });
      },
    },
  });
}
