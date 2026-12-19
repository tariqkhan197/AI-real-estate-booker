# Noor Estates: AI Real Estate Lead & Viewing Booker

Next.js (App Router) + Tailwind CSS + Supabase + Google Gemini (`gemini-2.5-flash`, function calling).

## 1. Install

```bash
npm install
```

## 2. Supabase

1. Create a free project at https://supabase.com
2. Open **SQL Editor -> New query**, paste all of `supabase/schema.sql`, and run it.
   This creates `properties` and `bookings`, enables RLS, and inserts 5 sample listings.
3. Copy the **Project URL** and the **anon / publishable key** from **Project Settings -> API**.

## 3. Gemini API key

Create a free key at https://aistudio.google.com/apikey

## 4. Environment variables

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
GEMINI_API_KEY=...
```

## 5. Run

```bash
npm run dev
```

Open http://localhost:3000

## Deploy to Vercel

1. Push the project to GitHub and import it at https://vercel.com/new
2. Add the same three environment variables under **Settings -> Environment Variables**
3. Deploy

## Where to see bookings

Public visitors can insert bookings but cannot read them (RLS).
View them in **Supabase -> Table Editor -> bookings**.

## Notes

- Prices are stored in PKR (rupees). 1 Kanal = 20 Marla.
- Sample property images are Unsplash URLs. If one goes missing, replace `image_url` in the `properties` table.
- Free Gemini keys have rate limits. The chat returns a friendly message on HTTP 429.
