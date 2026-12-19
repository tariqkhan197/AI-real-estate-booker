"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState, type FormEvent } from "react";
import { formatPrice, formatSize } from "@/lib/format";
import type { BookingInfo, Property } from "@/lib/types";
import { useChat } from "./ChatProvider";
import { BedIcon, ChatIcon, CheckIcon, CloseIcon, PinIcon, SendIcon } from "./icons";

type Message = {
  id: number;
  role: "user" | "assistant";
  content: string;
  properties?: Property[];
  booking?: BookingInfo | null;
};

const GREETING: Message = {
  id: 0,
  role: "assistant",
  content:
    "Assalam o Alaikum! I'm Noor, your property assistant. Tell me your budget, area or bedrooms, in English or Roman Urdu, and I'll find the best match.",
};

const SUGGESTIONS = [
  "Show me homes in Bahria Town",
  "DHA mein 2 crore tak ka plot?",
  "3 bedroom apartment in F-10",
];

function todayInPakistan() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function MiniPropertyCard({
  property,
  onBook,
}: {
  property: Property;
  onBook: (p: Property) => void;
}) {
  return (
    <div className="w-60 shrink-0 snap-start overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-black/10">
      <div className="relative h-28 bg-linear-to-br from-stone-300 to-stone-200">
        {property.image_url && (
          <img
            src={property.image_url}
            alt={property.title}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
            className="h-full w-full object-cover"
          />
        )}
        <span className="absolute bottom-2 right-2 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold shadow">
          {formatPrice(property.price)}
        </span>
      </div>
      <div className="p-3">
        <p className="line-clamp-2 text-sm font-medium leading-snug text-ink">
          {property.title}
        </p>
        <p className="mt-1 flex items-center gap-1 text-xs text-stone-500">
          <PinIcon className="h-3.5 w-3.5 text-gold" />
          <span className="truncate">{property.location}</span>
        </p>
        <p className="mt-1 flex items-center gap-3 text-xs text-stone-600">
          {property.bedrooms > 0 && (
            <span className="flex items-center gap-1">
              <BedIcon className="h-3.5 w-3.5" />
              {property.bedrooms}
            </span>
          )}
          <span>{formatSize(property.marla_size)}</span>
          <span>{property.property_type}</span>
        </p>
        <button
          type="button"
          onClick={() => onBook(property)}
          className="mt-3 w-full rounded-lg bg-ink py-2 text-xs font-medium text-white transition hover:bg-gold"
        >
          Book a viewing
        </button>
      </div>
    </div>
  );
}

function BookingForm({
  property,
  disabled,
  onCancel,
  onSubmit,
}: {
  property: Property;
  disabled: boolean;
  onCancel: () => void;
  onSubmit: (v: { name: string; phone: string; date: string }) => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState("");
  const min = todayInPakistan();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit({ name: name.trim(), phone: phone.trim(), date });
  }

  const field =
    "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/30";

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-stone-200 bg-stone-50 p-4"
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-gold">
            Book a viewing
          </p>
          <p className="mt-0.5 line-clamp-2 text-sm font-medium text-ink">
            {property.title}
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full p-1 text-stone-400 hover:bg-stone-200 hover:text-stone-700"
          aria-label="Cancel booking"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-2.5">
        <input
          required
          minLength={2}
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Full name"
          autoComplete="name"
          className={field}
        />
        <input
          required
          type="tel"
          pattern="\+?[0-9][0-9\s\-]{6,19}"
          title="Enter a valid phone number, e.g. 0300 1234567"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Phone, e.g. 0300 1234567"
          autoComplete="tel"
          className={field}
        />
        <input
          required
          type="date"
          min={min}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className={field}
        />
      </div>

      <button
        type="submit"
        disabled={disabled}
        className="mt-3 w-full rounded-lg bg-gold py-2.5 text-sm font-semibold text-white transition hover:bg-ink disabled:cursor-not-allowed disabled:opacity-50"
      >
        {disabled ? "Booking…" : "Confirm booking"}
      </button>
    </form>
  );
}

export default function ChatWidget() {
  const { isOpen, openChat, closeChat, bookingTarget, startBooking, clearBooking } =
    useChat();
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const nextId = useRef(1);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading, bookingTarget, isOpen]);

  useEffect(() => {
    if (isOpen && !bookingTarget) inputRef.current?.focus();
  }, [isOpen, bookingTarget]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;

    const userMsg: Message = { id: nextId.current++, role: "user", content };
    const history = [...messages, userMsg];
    setMessages(history);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // Send plain text turns only; the greeting is local UI.
          messages: history
            .filter((m) => m.id !== 0)
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) throw new Error(data?.error || "Request failed");

      setMessages((prev) => [
        ...prev,
        {
          id: nextId.current++,
          role: "assistant",
          content: data.reply,
          properties: data.properties ?? [],
          booking: data.booking ?? null,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: nextId.current++,
          role: "assistant",
          content:
            err instanceof Error && err.message !== "Request failed"
              ? err.message
              : "Sorry, I couldn't reach the server. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function submitBooking(v: { name: string; phone: string; date: string }) {
    if (!bookingTarget) return;
    const p = bookingTarget;
    clearBooking();
    await send(
      `Please book a viewing for "${p.title}" (property id: ${p.id}). My name is ${v.name}, my phone number is ${v.phone}, and my preferred date is ${v.date}.`,
    );
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void send(input);
  }

  const showSuggestions = messages.length === 1 && !bookingTarget;

  return (
    <>
      {/* Floating launcher */}
      {!isOpen && (
        <button
          type="button"
          onClick={openChat}
          aria-label="Open AI property assistant"
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-ink px-5 py-3.5 text-sm font-medium text-white shadow-2xl ring-1 ring-gold/40 transition hover:scale-105 hover:bg-gold"
        >
          <ChatIcon className="h-5 w-5" />
          <span className="hidden sm:inline">Ask Noor</span>
          <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-white" />
        </button>
      )}

      {/* Chat panel */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="AI property assistant"
          className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-white shadow-2xl sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[min(42rem,calc(100dvh-2.5rem))] sm:w-[26rem] sm:rounded-3xl sm:ring-1 sm:ring-black/10"
        >
          {/* Header */}
          <header className="flex items-center justify-between bg-ink px-5 py-4 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gold font-display text-lg">
                N
              </div>
              <div>
                <p className="font-medium leading-tight">Noor</p>
                <p className="flex items-center gap-1.5 text-xs text-white/60">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  AI property assistant
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeChat}
              aria-label="Close chat"
              className="rounded-full p-2 text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
          </header>

          {/* Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto bg-stone-50 px-4 py-5">
            {messages.map((m) => (
              <div
                key={m.id}
                className={m.role === "user" ? "flex justify-end" : "flex flex-col items-start"}
              >
                <div
                  className={
                    m.role === "user"
                      ? "max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-ink px-4 py-2.5 text-sm text-white"
                      : "max-w-[90%] whitespace-pre-wrap rounded-2xl rounded-bl-md bg-white px-4 py-2.5 text-sm text-stone-800 shadow-sm ring-1 ring-black/5"
                  }
                >
                  {m.content}
                </div>

                {m.properties && m.properties.length > 0 && (
                  <div className="no-scrollbar -mx-4 mt-3 flex w-[calc(100%+2rem)] snap-x gap-3 overflow-x-auto px-4 pb-1">
                    {m.properties.map((p) => (
                      <MiniPropertyCard
                        key={p.id}
                        property={p}
                        onBook={startBooking}
                      />
                    ))}
                  </div>
                )}

                {m.booking && (
                  <div className="mt-3 flex max-w-[90%] items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                    <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    <div>
                      <p className="font-medium">Viewing requested</p>
                      <p className="text-emerald-800/80">
                        {m.booking.propertyTitle} · {m.booking.preferredDate}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex">
                <div className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3.5 shadow-sm ring-1 ring-black/5">
                  {[0, 150, 300].map((d) => (
                    <span
                      key={d}
                      className="h-2 w-2 animate-bounce rounded-full bg-stone-400"
                      style={{ animationDelay: `${d}ms` }}
                    />
                  ))}
                </div>
              </div>
            )}

            {showSuggestions && (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void send(s)}
                    className="rounded-full border border-gold/50 bg-white px-3 py-1.5 text-xs text-stone-700 transition hover:bg-gold hover:text-white"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Booking form or text input */}
          {bookingTarget ? (
            <BookingForm
              key={bookingTarget.id}
              property={bookingTarget}
              disabled={loading}
              onCancel={clearBooking}
              onSubmit={submitBooking}
            />
          ) : (
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-stone-200 bg-white p-3"
            >
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={1000}
                placeholder="Type your message…"
                className="min-w-0 flex-1 rounded-full border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/30"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-white transition hover:bg-gold disabled:cursor-not-allowed disabled:opacity-40"
              >
                <SendIcon className="h-4 w-4" />
              </button>
            </form>
          )}
        </section>
      )}
    </>
  );
}
