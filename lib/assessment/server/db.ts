import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "./env";

let client: SupabaseClient | undefined;

/** Service-role client. Server only: it bypasses row-level security, so it never reaches the browser. */
export function db(): SupabaseClient {
  if (!client) {
    const { url, key } = env.supabase();
    client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  }
  return client;
}
