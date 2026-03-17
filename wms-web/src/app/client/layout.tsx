"use client";

import { ReactNode } from "react";
import { ClientAuthProvider } from "@/components/providers/ClientAuthProvider";

export default function ClientLayout({ children }: { children: ReactNode }) {
  return (
    <ClientAuthProvider>
      <div className="min-h-screen bg-zinc-950">
        {children}
      </div>
    </ClientAuthProvider>
  );
}
