import { Suspense } from "react";
import ChatWidget from "@/components/ChatWidget";
import { ChatProvider } from "@/components/ChatProvider";
import FeaturedProperties from "@/components/FeaturedProperties";
import OpenChatButton from "@/components/OpenChatButton";
import SiteHeader from "@/components/SiteHeader";

function PropertiesSkeleton() {
  return (
    <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-96 animate-pulse rounded-2xl bg-stone-200/70" />
      ))}
    </div>
  );
}

const STEPS = [
  {
    n: "01",
    title: "Tell Noor what you need",
    body: "Share your budget, preferred area and bedrooms in English or Roman Urdu.",
  },
  {
    n: "02",
    title: "Get matched instantly",
    body: "Noor searches our live listings and shows the best options right in the chat.",
  },
  {
    n: "03",
    title: "Book a private viewing",
    body: "Give your name, phone and preferred date. Our team calls to confirm the time.",
  },
];

export default function Home() {
  return (
    <ChatProvider>
      <main id="top">
        <SiteHeader />

        {/* Hero */}
        <section className="relative isolate overflow-hidden bg-ink text-white">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgba(184,151,90,0.28),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(184,151,90,0.12),transparent_50%)]" />
          <div className="mx-auto max-w-7xl px-5 pb-24 pt-36 sm:px-8 sm:pb-32 sm:pt-44">
            <p className="text-xs font-medium uppercase tracking-[0.3em] text-gold-light">
              Islamabad · Rawalpindi
            </p>
            <h1 className="mt-5 max-w-3xl font-display text-4xl leading-[1.1] sm:text-6xl">
              Find a home worthy of your family&apos;s next chapter.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
              Hand-picked homes in Bahria Town, DHA, F-10 and Westridge. Chat with
              Noor, our AI assistant, to shortlist properties and book a viewing in
              minutes.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <OpenChatButton className="rounded-full bg-gold px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-gold-light hover:text-ink">
                Chat with Noor
              </OpenChatButton>
              <a
                href="#properties"
                className="rounded-full border border-white/30 px-7 py-3.5 text-sm font-medium text-white transition hover:bg-white/10"
              >
                Browse properties
              </a>
            </div>
          </div>
        </section>

        {/* Featured properties */}
        <section id="properties" className="mx-auto max-w-7xl scroll-mt-4 px-5 py-20 sm:px-8">
          <p className="text-xs font-medium uppercase tracking-[0.3em] text-gold">
            Featured
          </p>
          <h2 className="mt-3 font-display text-3xl sm:text-4xl">Available properties</h2>
          <p className="mt-3 max-w-xl text-stone-600">
            Filter by location and type, or just ask Noor.
          </p>
          <div className="mt-10">
            <Suspense fallback={<PropertiesSkeleton />}>
              <FeaturedProperties />
            </Suspense>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-4 bg-white py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <p className="text-xs font-medium uppercase tracking-[0.3em] text-gold">
              How it works
            </p>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl">
              From question to viewing in three steps
            </h2>
            <div className="mt-12 grid gap-10 md:grid-cols-3">
              {STEPS.map((s) => (
                <div key={s.n} className="border-t border-gold/50 pt-6">
                  <p className="font-display text-3xl text-gold">{s.n}</p>
                  <h3 className="mt-3 text-lg font-medium">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-600">{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <footer className="bg-ink py-10 text-center text-sm text-white/50">
          <p>
            <span className="font-display text-white">Noor Estates</span> · Islamabad &amp;
            Rawalpindi
          </p>
          <p className="mt-2 text-xs">
            Sample listings for demonstration. Prices and details are illustrative.
          </p>
        </footer>
      </main>

      <ChatWidget />
    </ChatProvider>
  );
}
