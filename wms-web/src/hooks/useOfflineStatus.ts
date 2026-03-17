"use client";

import { useState, useEffect, useRef } from "react";
import { useApi } from "@/lib/api";

/**
 * Detects if the WMS API is truly reachable via a heartbeat ping.
 * Falls back to navigator.onLine for immediate network drops.
 */
export function useOfflineStatus() {
  const [isOnline, setIsOnline] = useState(true);
  const api = useApi();
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // Initial sync
    setIsOnline(navigator.onLine);

    const handleNetworkChange = () => setIsOnline(navigator.onLine);

    window.addEventListener("online", handleNetworkChange);
    window.addEventListener("offline", handleNetworkChange);

    // Periodic active ping to the backend (every 15 seconds)
    const pingServer = async () => {
      if (!navigator.onLine) return; // Don't ping if hardware is offline
      
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);
        
        await fetch(`${process.env.NEXT_PUBLIC_WMS_API_URL || "http://localhost:5232/api"}/apidashboard/kpis`, { signal: controller.signal }); 
        clearTimeout(timeoutId);
        setIsOnline(true);
      } catch (err) {
        // If the server returns 503/504 or times out, we are offline to the app
        setIsOnline(false);
      }
      
      timeoutRef.current = setTimeout(pingServer, 15000);
    };

    pingServer();

    return () => {
      window.removeEventListener("online", handleNetworkChange);
      window.removeEventListener("offline", handleNetworkChange);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [api]);

  return isOnline;
}
