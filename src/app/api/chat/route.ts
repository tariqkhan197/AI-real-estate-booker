import { ApiError, GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import type { Content, FunctionDeclaration, Part } from "@google/genai";
import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { formatPrice, formatSize } from "@/lib/format";
import { sendBookingEmail } from "@/lib/notify";
import type { BookingInfo, Property } from "@/lib/types";

// Google retired gemini-2.5-flash for new API users. Override with GEMINI_MODEL in
// .env.local if Google renames or retires this model again.
const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const MAX_TOOL_ROUNDS = 5; // safety cap on function-calling loops
const MAX_HISTORY = 20; // messages kept from the client
const MAX_CHARS = 2000; // per message
const MAX_RESULTS = 4; // property cards shown per search

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PHONE_RE = /^\+?[0-9][0-9\s-]{6,19}$/;
const STOPWORDS = new Set([
  "in", "mein", "me", "main", "ka", "ki", "ke", "the", "near", "area", "of", "and", "or", "at",
]);

type ClientMessage = { role: "user" | "assistant"; content: string };

type ToolResult = {
  output: Record<string, unknown>; // sent back to Gemini
  properties?: Property[]; // shown as cards in the chat UI
  booking?: BookingInfo; // shown as a confirmation in the chat UI
};

/* -------------------------------------------------------------------------- */
/*  Tool (function) declarations                                              */
/* -------------------------------------------------------------------------- */

const searchPropertiesTool: FunctionDeclaration = {
  name: "search_properties",
  description:
    "Search the available properties. Use it whenever the user wants to see, find or compare properties, or mentions a budget, area or number of bedrooms. All filters are optional.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      location: {
        type: Type.STRING,
        description:
          "Area or city keyword, e.g. 'Bahria Town', 'DHA', 'F-10', 'Westridge', 'Islamabad', 'Rawalpindi'.",
      },
      min_price: {
        type: Type.NUMBER,
        description:
          "Minimum price in PKR rupees. 1 lakh = 100000, 1 crore = 10000000.",
      },
      max_price: {
        type: Type.NUMBER,
        description:
          "Maximum budget in PKR rupees. 1 lakh = 100000, 1 crore = 10000000.",
      },
      bedrooms: {
        type: Type.INTEGER,
        description: "Minimum number of bedrooms.",
      },
      property_type: {
        type: Type.STRING,
        description: "One of: House, Apartment, Villa, Plot, Penthouse.",
      },
    },
  },
};

const bookViewingTool: FunctionDeclaration = {
  name: "book_viewing",
  description:
    "Book a viewing for one property. Call this ONLY after the user has chosen a specific property AND given their full name, phone number and preferred date. Never invent any of these values.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      property_id: {
        type: Type.STRING,
        description:
          "The property's UUID, exactly as returned by search_properties or given in the user's message.",
      },
      customer_name: { type: Type.STRING, description: "Customer's full name." },
      customer_phone: {
        type: Type.STRING,
        description: "Customer's phone number, e.g. 0300 1234567 or +92 300 1234567.",
      },
      preferred_date: {
        type: Type.STRING,
        description: "Preferred viewing date in YYYY-MM-DD format. Must not be in the past.",
      },
    },
    required: ["property_id", "customer_name", "customer_phone", "preferred_date"],
  },
};

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

function pakistanToday() {
  const now = new Date();
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now); // YYYY-MM-DD
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Karachi",
    weekday: "long",
  }).format(now);
  return { date, weekday };
}

function buildSystemInstruction(today: { date: string; weekday: string }) {
  return `You are Noor, the friendly AI property assistant for Noor Estates, a real estate agency in Islamabad and Rawalpindi, Pakistan.
Today is ${today.weekday}, ${today.date} (Pakistan time).

STYLE
- Warm, polite and concise: 1 to 3 short sentences. Plain text only: no markdown, no bullet lists, no tables, no asterisks.
- Reply in the user's language: English or Roman Urdu (Urdu written in English letters). If they mix both, mix naturally. Never write Urdu script unless the user does.
- Give prices in PKR using lakh/crore, e.g. "PKR 3.85 Crore". 1 crore = 10,000,000 and 1 lakh = 100,000. 1 Kanal = 20 Marla.

SEARCHING
- Call search_properties whenever the user asks about properties, a budget, an area or bedrooms. Convert budgets to rupees (e.g. "2 crore" = 20000000).
- Property cards are shown to the user automatically in the chat, so do not repeat every detail. Briefly point out the best match and suggest a next step (such as booking a viewing).
- Only talk about properties returned by the tools. Never invent properties, prices or ids.
- If nothing matches, say so and offer to widen the budget, area or bedrooms. You may run another search with looser filters.

BOOKING A VIEWING
- You need: which property, full name, phone number and preferred date. Ask only for what is still missing.
- Convert relative dates ("kal", "tomorrow", "Saturday") to YYYY-MM-DD using today's date. The date must not be in the past.
- Call book_viewing only when you have all details and a real property_id from a search result or from the user's message.
- After a successful booking, confirm the property and date, and say our team will call to confirm the time. If it fails, explain simply what to fix.
- Never say a booking is done unless book_viewing returned success.

Stay on topic: property in Islamabad/Rawalpindi and viewings. For legal or tax questions, suggest speaking to our team.`;
}

function toNumber(v: unknown): number | undefined {
  const n = typeof v === "string" ? Number(v.replace(/,/g, "")) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : undefined;
}

function toText(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function parseMessages(body: unknown): ClientMessage[] | null {
  const raw = (body as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(raw)) return null;

  const cleaned: ClientMessage[] = [];
  for (const item of raw.slice(-MAX_HISTORY)) {
    if (!item || typeof item !== "object") continue;
    const { role, content } = item as Record<string, unknown>;
    if (typeof content !== "string") continue;
    if (role !== "user" && role !== "assistant") continue;
    const text = content.trim().slice(0, MAX_CHARS);
    if (text) cleaned.push({ role, content: text });
  }

  // Gemini conversations must start with a user turn and end with one.
  while (cleaned.length && cleaned[0].role !== "user") cleaned.shift();
  if (!cleaned.length || cleaned[cleaned.length - 1].role !== "user") return null;
  return cleaned;
}

/* -------------------------------------------------------------------------- */
/*  Tool implementations (Supabase)                                           */
/* -------------------------------------------------------------------------- */

async function searchProperties(args: Record<string, unknown>): Promise<ToolResult> {
  const supabase = getSupabase();

  let query = supabase
    .from("properties")
    .select("*")
    .order("price", { ascending: true })
    .limit(200);

  const minPrice = toNumber(args.min_price);
  const maxPrice = toNumber(args.max_price);
  const bedrooms = toNumber(args.bedrooms);
  const type = toText(args.property_type).replace(/[%_*,()]/g, "");

  if (minPrice !== undefined) query = query.gte("price", minPrice);
  if (maxPrice !== undefined) query = query.lte("price", maxPrice);
  if (bedrooms !== undefined) query = query.gte("bedrooms", bedrooms);
  if (type) query = query.ilike("property_type", type);

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  let rows = (data ?? []) as Property[];

  // Location: every keyword must appear in the title or location text.
  const tokens = toText(args.location)
    .toLowerCase()
    .split(/[\s,]+/)
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
  if (tokens.length) {
    rows = rows.filter((p) => {
      const haystack = `${p.title} ${p.location}`.toLowerCase();
      return tokens.every((t) => haystack.includes(t));
    });
  }

  const top = rows.slice(0, MAX_RESULTS);

  return {
    properties: top,
    output: {
      count: top.length,
      total_matches: rows.length,
      ...(top.length === 0
        ? { note: "No properties matched. Suggest relaxing the budget, area or bedrooms." }
        : {}),
      properties: top.map((p) => ({
        id: p.id,
        title: p.title,
        location: p.location,
        price_pkr: p.price,
        price: formatPrice(p.price),
        bedrooms: p.bedrooms,
        size: formatSize(p.marla_size),
        type: p.property_type,
        description: p.description,
      })),
    },
  };
}

async function bookViewing(
  args: Record<string, unknown>,
  today: string,
): Promise<ToolResult> {
  const fail = (message: string): ToolResult => ({
    output: { success: false, error: message },
  });

  const propertyId = toText(args.property_id);
  const name = toText(args.customer_name);
  const phone = toText(args.customer_phone);
  const date = toText(args.preferred_date);

  if (!UUID_RE.test(propertyId))
    return fail("Invalid property_id. Use the exact id from search_properties.");
  if (name.length < 2 || name.length > 100)
    return fail("The customer's full name is missing or invalid.");
  if (!PHONE_RE.test(phone))
    return fail("The phone number looks invalid. Ask for a valid number, e.g. 0300 1234567.");
  if (!isValidDate(date))
    return fail("preferred_date must be a real date in YYYY-MM-DD format.");
  if (date < today)
    return fail(`The preferred date is in the past. Today is ${today}.`);

  const supabase = getSupabase();

  const { data: property, error: findError } = await supabase
    .from("properties")
    .select("id, title")
    .eq("id", propertyId)
    .maybeSingle();
  if (findError) throw new Error(findError.message);
  if (!property)
    return fail("Property not found. Search again and use the exact id from the results.");

  // NOTE: no `.select()` after insert. Public users may INSERT bookings but not
  // read them (RLS), and `.select()` would make the insert fail.
  const { error: insertError } = await supabase.from("bookings").insert({
    property_id: property.id,
    customer_name: name,
    customer_phone: phone,
    preferred_date: date,
    status: "pending",
  });
  if (insertError) throw new Error(insertError.message);

  // Email the owner. Awaited so it finishes before the serverless function ends;
  // it never throws, so a mail problem can't undo the saved booking.
  await sendBookingEmail({
    propertyTitle: property.title,
    customerName: name,
    customerPhone: phone,
    preferredDate: date,
  });

  return {
    booking: { propertyTitle: property.title, preferredDate: date },
    output: {
      success: true,
      property_title: property.title,
      preferred_date: date,
      status: "pending",
      message: "Booking saved. The team will call to confirm the exact time.",
    },
  };
}

async function runTool(
  name: string | undefined,
  args: Record<string, unknown>,
  today: string,
): Promise<ToolResult> {
  try {
    if (name === "search_properties") return await searchProperties(args);
    if (name === "book_viewing") return await bookViewing(args, today);
    return { output: { error: `Unknown tool: ${name}` } };
  } catch (err) {
    console.error(`[chat] tool ${name} failed:`, err);
    return {
      output: {
        success: false,
        error: "A temporary database error occurred. Apologise briefly and ask the user to try again.",
      },
    };
  }
}

/* -------------------------------------------------------------------------- */
/*  POST /api/chat                                                            */
/* -------------------------------------------------------------------------- */

export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "The server is missing GEMINI_API_KEY." },
      { status: 500 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const messages = parseMessages(body);
  if (!messages) {
    return NextResponse.json(
      { error: "Send a `messages` array that ends with a user message." },
      { status: 400 },
    );
  }

  const today = pakistanToday();
  const ai = new GoogleGenAI({ apiKey });

  const contents: Content[] = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  let properties: Property[] = [];
  let booking: BookingInfo | null = null;
  let reply = "";

  try {
    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents,
        config: {
          systemInstruction: buildSystemInstruction(today),
          tools: [{ functionDeclarations: [searchPropertiesTool, bookViewingTool] }],
          // Gemini 3.x: keep default temperature; use thinkingLevel (not thinkingBudget)
          maxOutputTokens: 1000,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        },
      });

      const calls = response.functionCalls;
      if (!calls || calls.length === 0) {
        reply = response.text?.trim() ?? "";
        break;
      }

      // Keep the model's function-call turn in the history, then answer it.
      const modelTurn = response.candidates?.[0]?.content;
      if (modelTurn) contents.push(modelTurn);

      const responseParts: Part[] = [];
      for (const call of calls) {
        const result = await runTool(call.name, call.args ?? {}, today.date);
        if (call.name === "search_properties") properties = result.properties ?? [];
        if (result.booking) booking = result.booking;
        responseParts.push({
          functionResponse: {
            id: call.id, // Gemini 3.x requires the id of the matching call
            name: call.name ?? "unknown",
            response: result.output,
          },
        });
      }
      contents.push({ role: "user", parts: responseParts });
    }
  } catch (err) {
    console.error("[chat] Gemini request failed:", err);
    if (err instanceof ApiError && err.status === 429) {
      return NextResponse.json(
        { error: "I'm getting a lot of requests right now. Please try again in a minute." },
        { status: 429 },
      );
    }
    const detail = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      {
        error:
          process.env.NODE_ENV === "development"
            ? `Gemini error: ${detail.slice(0, 300)}`
            : "Sorry, something went wrong on my side. Please try again.",
      },
      { status: 500 },
    );
  }

  if (!reply) {
    reply = booking
      ? "Your viewing request is saved. Our team will call you shortly to confirm."
      : "Sorry, I didn't catch that. Could you rephrase?";
  }

  return NextResponse.json({ reply, properties, booking });
}