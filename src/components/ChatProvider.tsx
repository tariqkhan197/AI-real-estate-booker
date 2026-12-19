"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Property } from "@/lib/types";

type ChatContextValue = {
  isOpen: boolean;
  /** Property the visitor wants to book; shows the booking form in the chat */
  bookingTarget: Property | null;
  openChat: () => void;
  closeChat: () => void;
  startBooking: (property: Property) => void;
  clearBooking: () => void;
};

const ChatContext = createContext<ChatContextValue | null>(null);

export function ChatProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [bookingTarget, setBookingTarget] = useState<Property | null>(null);

  const openChat = useCallback(() => setIsOpen(true), []);
  const closeChat = useCallback(() => setIsOpen(false), []);
  const startBooking = useCallback((property: Property) => {
    setBookingTarget(property);
    setIsOpen(true);
  }, []);
  const clearBooking = useCallback(() => setBookingTarget(null), []);

  const value = useMemo(
    () => ({ isOpen, bookingTarget, openChat, closeChat, startBooking, clearBooking }),
    [isOpen, bookingTarget, openChat, closeChat, startBooking, clearBooking],
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChat must be used inside <ChatProvider>");
  return ctx;
}
