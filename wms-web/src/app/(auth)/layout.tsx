"use client";

// Shared layout for all auth pages — centered card on a dark gradient background
import { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
      <div className="relative w-full max-w-md">
        {/* Ambient glow */}
        <div className="absolute -top-20 -left-20 h-64 w-64 rounded-full bg-indigo-600/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-purple-600/20 blur-3xl pointer-events-none" />
        {/* Card */}
        <div className="relative bg-zinc-900/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl p-8">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/30" />
            <span className="text-xl font-bold tracking-tight text-white">
              WMS <span className="text-indigo-400">PRO</span>
            </span>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
