"use client";

import { useChat } from "./ChatProvider";
import { ChatIcon } from "./icons";

export default function SiteHeader() {
  const { openChat } = useChat();

  return (
    <header className="absolute inset-x-0 top-0 z-30">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <a href="#top" className="font-display text-xl tracking-wide text-white">
          Noor<span className="text-gold-light"> Estates</span>
        </a>

        <nav className="hidden items-center gap-8 text-sm text-white/80 md:flex">
          <a href="#properties" className="transition hover:text-white">
            Properties
          </a>
          <a href="#how-it-works" className="transition hover:text-white">
            How it works
          </a>
        </nav>

        <button
          type="button"
          onClick={openChat}
          className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm font-medium text-white backdrop-blur transition hover:bg-white/20"
        >
          <ChatIcon className="h-4 w-4" />
          Chat with AI
        </button>
      </div>
    </header>
  );
}
