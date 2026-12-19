"use client";

import type { ReactNode } from "react";
import { useChat } from "./ChatProvider";

export default function OpenChatButton({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const { openChat } = useChat();
  return (
    <button type="button" onClick={openChat} className={className}>
      {children}
    </button>
  );
}
