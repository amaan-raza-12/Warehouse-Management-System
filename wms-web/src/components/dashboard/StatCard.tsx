"use client";

import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";

interface StatCardProps {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
  trend?: {
    value: string;
    positive: boolean;
  };
  delay?: number;
}

export function StatCard({ title, value, description, icon: Icon, trend, delay = 0 }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
    >
      <Card className="bento-card group h-full">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="rounded-2xl bg-primary/10 p-3 ring-1 ring-primary/20 transition-all group-hover:bg-primary/20">
              <Icon className="h-6 w-6 text-primary" />
            </div>
            {trend && (
              <span className={`text-xs font-medium ${trend.positive ? "text-emerald-400" : "text-rose-400"}`}>
                {trend.positive ? "+" : "-"}{trend.value}
              </span>
            )}
          </div>
          
          <div>
            <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
            <p className="mt-1 text-3xl font-bold tracking-tight">{value}</p>
          </div>
          
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
        
        {/* Decorative elements */}
        <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-primary/5 blur-3xl transition-all group-hover:bg-primary/10" />
      </Card>
    </motion.div>
  );
}
