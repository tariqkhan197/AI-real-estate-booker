import { createClient } from "@supabase/supabase-js";

/**
 * Server-side Supabase client using the public anon key.
 * Access is controlled by the Row Level Security policies in supabase/schema.sql:
 *   - anyone can read `properties`
 *   - anyone can insert into `bookings` (but nobody can read them back)
 */
export function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY environment variable.",
    );
  }

  return createClient(url, key, { auth: { persistSession: false } });
}
