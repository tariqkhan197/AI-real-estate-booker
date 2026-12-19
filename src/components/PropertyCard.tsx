"use client";
/* eslint-disable @next/next/no-img-element */

import { formatPrice, formatSize } from "@/lib/format";
import type { Property } from "@/lib/types";
import { useChat } from "./ChatProvider";
import { AreaIcon, BedIcon, PinIcon } from "./icons";

export default function PropertyCard({ property }: { property: Property }) {
  const { startBooking } = useChat();

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5 transition hover:-translate-y-1 hover:shadow-xl">
      <div className="relative aspect-[4/3] overflow-hidden bg-linear-to-br from-stone-300 to-stone-200">
        {property.image_url && (
          <img
            src={property.image_url}
            alt={property.title}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
          />
        )}
        <span className="absolute left-3 top-3 rounded-full bg-ink/80 px-3 py-1 text-xs font-medium text-white backdrop-blur">
          {property.property_type}
        </span>
        <span className="absolute bottom-3 right-3 rounded-full bg-white px-3 py-1 text-sm font-semibold text-ink shadow">
          {formatPrice(property.price)}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-lg leading-snug text-ink">{property.title}</h3>

        <p className="mt-2 flex items-center gap-1.5 text-sm text-stone-500">
          <PinIcon className="h-4 w-4 text-gold" />
          {property.location}
        </p>

        <div className="mt-4 flex items-center gap-5 text-sm text-stone-700">
          {property.bedrooms > 0 && (
            <span className="flex items-center gap-1.5">
              <BedIcon className="h-4 w-4 text-stone-400" />
              {property.bedrooms} Beds
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <AreaIcon className="h-4 w-4 text-stone-400" />
            {formatSize(property.marla_size)}
          </span>
        </div>

        {property.description && (
          <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-stone-500">
            {property.description}
          </p>
        )}

        <button
          type="button"
          onClick={() => startBooking(property)}
          className="mt-5 w-full rounded-xl bg-ink px-4 py-3 text-sm font-medium text-white transition hover:bg-gold"
        >
          Book a viewing
        </button>
      </div>
    </article>
  );
}
