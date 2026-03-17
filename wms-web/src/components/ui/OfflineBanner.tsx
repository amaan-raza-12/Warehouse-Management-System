"use client";

import { useOfflineStatus } from "@/hooks/useOfflineStatus";
import { WifiOff } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

/**
 * A global banner that slides in from the top when the user goes offline.
 * Automatically disappears when connectivity is restored.
 */
export function OfflineBanner() {
  const isOnline = useOfflineStatus();

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          initial={{ y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -60, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="fixed top-0 left-0 right-0 z-[9999] flex items-center justify-center gap-3 
                     bg-gradient-to-r from-amber-500/90 to-orange-500/90 
                     backdrop-blur-md text-white py-3 px-6 shadow-xl shadow-amber-500/20"
        >
          <WifiOff className="h-4 w-4 animate-pulse" />
          <span className="text-sm font-semibold tracking-wide">
            You are offline — live updates are paused
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
