"use client";

import { useEffect, useRef, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import type { RealtimeChannel } from "@supabase/supabase-js";

interface UseRealtimeOptions {
  /** The Postgres table name to listen for changes on (e.g. "Movements") */
  table: string;
  /** The Postgres schema (default: "public") */
  schema?: string;
  /** Optional filter, critical for multi-tenant isolation (e.g. `tenant_id=eq.123`) */
  filter?: string;
  /** Callback fired when an INSERT, UPDATE, or DELETE event occurs, AND after reconnection */
  onDataChange: () => void;
  /** Debounce interval in ms to avoid hammering the API (default: 800ms) */
  debounceMs?: number;
}

/**
 * A reusable hook that subscribes to Supabase Realtime changes on a given table.
 * It will debounce rapid events and call `onDataChange` once they settle.
 * It also triggers `onDataChange` whenever the connection is restored to close sync gaps.
 */
export function useRealtime({
  table,
  schema = "public",
  filter,
  onDataChange,
  debounceMs = 800,
}: UseRealtimeOptions) {
  const channelRef = useRef<RealtimeChannel | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Stable ref for the callback so we don't re-subscribe on every render
  const callbackRef = useRef(onDataChange);
  callbackRef.current = onDataChange;

  const debouncedCallback = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      callbackRef.current();
    }, debounceMs);
  }, [debounceMs]);

  useEffect(() => {
    // Unique channel name per table+filter combo
    const channelName = `realtime-${schema}-${table}-${filter || 'all'}`;

    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        { event: "*", schema, table, filter },
        () => {
          debouncedCallback();
        }
      )
      .subscribe((status) => {
        // Handle reconnection "Sync Gap"
        // If the socket drops and reconnects, we might have missed events.
        // Firing the callback forces a fresh API fetch to ensure integrity.
        if (status === "SUBSCRIBED") {
          // Fire immediately upon establishing connection to catch anything missed
          callbackRef.current();
        }
      });

    channelRef.current = channel;

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      supabase.removeChannel(channel);
    };
  }, [table, schema, filter, debouncedCallback]);
}
