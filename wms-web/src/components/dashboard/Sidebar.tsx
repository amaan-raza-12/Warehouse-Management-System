"use client";

import { motion } from "framer-motion";
import { LayoutDashboard, Package, ShoppingCart, Users, Settings, LogOut, Map, ArrowDownToLine, HandMetal, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";

const navItems = [
  { id: "dashboard", icon: LayoutDashboard, label: "Dashboard", href: "/" },
  { id: "receiving", icon: ArrowDownToLine, label: "Receiving", href: "/receiving" },
  { id: "picking", icon: HandMetal, label: "Picking", href: "/picking" },
  { id: "orders", icon: ShoppingCart, label: "Orders", href: "/orders" },
  { id: "inventory", icon: Package, label: "Inventory", href: "/inventory" },
  { id: "map", icon: Map, label: "Sections Map", href: "/map" },
  { id: "items", icon: Package, label: "Items", href: "/items" },
  { id: "customers", icon: Users, label: "Customers", href: "/customers" },
  { id: "users", icon: Users, label: "Team & Users", href: "/users" },
  { id: "settings", icon: Settings, label: "Settings", href: "/settings" },
];

export function Sidebar() {
  const pathname = usePathname();
  const { currentUser, isLoading, logout } = useAuth();

  return (
    <div className="flex h-screen w-72 flex-col border-r border-white/5 bg-zinc-950/50 p-6 backdrop-blur-xl">
      <div className="flex items-center gap-3 px-2 py-6">
        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/20" />
        <span className="text-xl font-bold tracking-tight">WMS <span className="text-primary">PRO</span></span>
      </div>
      
      <div className="flex flex-1 flex-col gap-2 py-8 overflow-y-auto custom-scrollbar pr-2">
        {navItems.map((item) => {
          // RBAC Check — admins see everything; workers see only granted modules
          if (currentUser && !currentUser.isAdmin && !currentUser.permissions[item.id]) {
            return null;
          }

          const isActive = pathname === item.href;
          
          return (
            <Link key={item.href} href={item.href} className="outline-none">
              <Button
                variant="ghost"
                tabIndex={-1}
                className={cn(
                  "group relative h-12 w-full justify-start gap-4 rounded-2xl px-4 text-muted-foreground transition-all hover:bg-white/5 hover:text-white",
                  isActive && "bg-white/5 text-white"
                )}
              >
                <item.icon className={cn("h-5 w-5 transition-transform group-hover:scale-110", isActive && "text-primary")} />
                <span className="font-medium">{item.label}</span>
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active"
                    className="absolute right-2 h-1.5 w-1.5 rounded-full bg-primary"
                  />
                )}
              </Button>
            </Link>
          );
        })}
      </div>
      
      <div className="mt-auto flex flex-col gap-3 border-t border-white/5 pt-6">
        {/* User Info */}
        {!isLoading && currentUser && (
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="h-9 w-9 rounded-full bg-gradient-to-br from-indigo-500/40 to-purple-600/40 border border-white/10 flex items-center justify-center font-bold text-xs uppercase text-white flex-shrink-0">
              {currentUser.staffName.slice(0, 2)}
            </div>
            <div className="flex flex-col truncate flex-1">
              <span className="text-sm font-semibold truncate text-white">{currentUser.staffName}</span>
              <div className="flex items-center gap-1">
                {currentUser.isAdmin && <ShieldCheck className="h-3 w-3 text-indigo-400" />}
                <span className="text-xs text-muted-foreground truncate">{currentUser.roleLabel}</span>
              </div>
            </div>
          </div>
        )}

        {/* Logout Button */}
        <Button
          variant="ghost"
          onClick={logout}
          className="h-11 justify-start gap-4 rounded-2xl px-4 text-rose-400 hover:bg-rose-500/10 hover:text-rose-400"
        >
          <LogOut className="h-5 w-5" />
          <span className="font-medium">Logout</span>
        </Button>
      </div>
    </div>
  );
}
