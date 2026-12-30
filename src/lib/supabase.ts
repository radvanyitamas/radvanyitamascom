import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Hiányzó Supabase konfiguráció a környezeti változókból.");
}

export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);