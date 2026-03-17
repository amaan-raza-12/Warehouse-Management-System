"use client";

import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function WarehouseMapPreview() {
  return (
    <Card className="bento-card group col-span-2 row-span-2">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold tracking-tight">Warehouse Floor</h3>
          <p className="text-sm text-muted-foreground">Live visualization of your assets</p>
        </div>
        <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
          Optimized
        </Badge>
      </div>
      
      <div className="relative aspect-[16/9] w-full rounded-2xl bg-zinc-950/50 p-4 ring-1 ring-white/5">
        {/* Simple Grid Mockup */}
        <div className="grid h-full grid-cols-6 grid-rows-4 gap-2 opacity-50">
          {[...Array(24)].map((_, i) => (
            <motion.div
              key={i}
              className="rounded-lg bg-zinc-800/50 border border-white/5"
              whileHover={{ scale: 1.05, backgroundColor: "rgba(99, 102, 241, 0.2)" }}
            />
          ))}
        </div>
        
        {/* Highlighted sections */}
        <div className="absolute top-[20%] left-[30%] h-[40%] w-[20%] rounded-xl bg-primary/20 ring-1 ring-primary/40 backdrop-blur-sm" />
        <div className="absolute top-[50%] left-[60%] h-[30%] w-[15%] rounded-xl bg-orange-500/20 ring-1 ring-orange-500/40 backdrop-blur-sm" />
        
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="rounded-full bg-white px-6 py-2 text-sm font-semibold text-black shadow-xl">
            Open Map Editor
          </div>
        </div>
      </div>
    </Card>
  );
}
