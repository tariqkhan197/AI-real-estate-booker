"use client";

import { useMemo, useState } from "react";
import type { Property } from "@/lib/types";
import PropertyCard from "./PropertyCard";

function FilterSelect({
  label,
  value,
  onChange,
  options,
  allLabel,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  allLabel: string;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-xs font-medium uppercase tracking-wider text-stone-500">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-w-52 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-normal normal-case tracking-normal text-ink outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/30"
      >
        <option value="all">{allLabel}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function PropertyBrowser({ properties }: { properties: Property[] }) {
  const [location, setLocation] = useState("all");
  const [type, setType] = useState("all");

  const locations = useMemo(
    () => Array.from(new Set(properties.map((p) => p.location))).sort(),
    [properties],
  );
  const types = useMemo(
    () => Array.from(new Set(properties.map((p) => p.property_type))).sort(),
    [properties],
  );
  const filtered = useMemo(
    () =>
      properties.filter(
        (p) =>
          (location === "all" || p.location === location) &&
          (type === "all" || p.property_type === type),
      ),
    [properties, location, type],
  );

  const hasFilters = location !== "all" || type !== "all";

  return (
    <div>
      <div className="flex flex-wrap items-end gap-4">
        <FilterSelect
          label="Location"
          value={location}
          onChange={setLocation}
          options={locations}
          allLabel="All locations"
        />
        <FilterSelect
          label="Type"
          value={type}
          onChange={setType}
          options={types}
          allLabel="All types"
        />
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setLocation("all");
              setType("all");
            }}
            className="pb-2.5 text-sm font-medium text-gold underline-offset-4 hover:underline"
          >
            Clear filters
          </button>
        )}
        <p className="ml-auto pb-2.5 text-sm text-stone-500">
          {filtered.length} {filtered.length === 1 ? "property" : "properties"}
        </p>
      </div>

      {filtered.length > 0 ? (
        <div className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-dashed border-stone-300 bg-white/60 p-10 text-center text-stone-500">
          {properties.length === 0
            ? "No properties yet. Run supabase/schema.sql to add the sample listings."
            : "No properties match these filters. Try a different location or type."}
        </div>
      )}
    </div>
  );
}
