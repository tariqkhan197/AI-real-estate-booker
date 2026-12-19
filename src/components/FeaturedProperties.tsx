import { connection } from "next/server";
import { getSupabase } from "@/lib/supabase";
import type { Property } from "@/lib/types";
import PropertyBrowser from "./PropertyBrowser";

/**
 * Async Server Component: loads properties from Supabase on every request.
 * `connection()` opts this component into request-time rendering so Next.js
 * never bakes the listing into the build output.
 */
export default async function FeaturedProperties() {
  await connection();

  let properties: Property[] = [];
  let errorMessage: string | null = null;

  try {
    const { data, error } = await getSupabase()
      .from("properties")
      .select("*")
      .order("price", { ascending: false });
    if (error) throw new Error(error.message);
    properties = (data ?? []) as Property[];
  } catch (err) {
    errorMessage = err instanceof Error ? err.message : "Unknown error";
  }

  if (errorMessage) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        <p className="font-medium">We couldn&apos;t load the properties.</p>
        <p className="mt-1 text-red-700/80">{errorMessage}</p>
        <p className="mt-3 text-red-700/80">
          Check your Supabase environment variables and that you ran
          supabase/schema.sql.
        </p>
      </div>
    );
  }

  return <PropertyBrowser properties={properties} />;
}
