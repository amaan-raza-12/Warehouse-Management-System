"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useClientAuth } from "@/components/providers/ClientAuthProvider";
import {
  ShoppingBag, LogOut, Package, Clock, CheckCircle, Truck,
  XCircle, FileText, Crown, ArrowRight, Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";

const API_BASE_URL = process.env.NEXT_PUBLIC_WMS_API_URL || "http://localhost:5232/api";

interface Order {
  id: number;
  orderNumber: string;
  status: string;
  orderDate: string;
  totalAmount: number;
  notes: string | null;
  lineCount: number;
}

const tierColors: Record<string, string> = {
  Free: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
  Silver: "bg-slate-400/10 text-slate-300 border-slate-400/20",
  Gold: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  Diamond: "bg-cyan-400/10 text-cyan-300 border-cyan-400/20",
};

const statusIcons: Record<string, any> = {
  Draft: Clock,
  Processing: Package,
  Picked: CheckCircle,
  Shipped: Truck,
  Cancelled: XCircle,
  Invoiced: FileText,
};

const statusColors: Record<string, string> = {
  Draft: "text-zinc-400 bg-zinc-500/10",
  Processing: "text-amber-400 bg-amber-500/10",
  Picked: "text-emerald-400 bg-emerald-500/10",
  Shipped: "text-blue-400 bg-blue-500/10",
  Cancelled: "text-rose-400 bg-rose-500/10",
  Invoiced: "text-purple-400 bg-purple-500/10",
};

export default function ClientDashboardPage() {
  const router = useRouter();
  const { clientUser, isLoading, isAuthenticated, token, logout } = useClientAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/client/login");
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (token) {
      fetch(`${API_BASE_URL}/apiclientportal/orders`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.data) setOrders(data.data);
        })
        .catch(console.error)
        .finally(() => setOrdersLoading(false));
    }
  }, [token]);

  const handleLogout = () => {
    logout();
    router.push("/client/login");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  if (!clientUser) return null;

  const tierClass = tierColors[clientUser.tier] || tierColors.Free;

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-white/5 bg-zinc-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/20 flex items-center justify-center">
              <ShoppingBag className="h-4 w-4 text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight text-white">
              WMS <span className="text-emerald-400">Client</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-zinc-400">{clientUser.name}</span>
            <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${tierClass}`}>
              <Crown className="inline h-3 w-3 mr-1 -mt-0.5" />
              {clientUser.tier}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="text-zinc-400 hover:text-white gap-1.5"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Profile + Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Profile Card */}
          <div className="bg-zinc-900/50 border border-white/5 rounded-2xl p-6">
            <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-500 mb-4">Profile</h3>
            <p className="text-lg font-semibold text-white">{clientUser.name}</p>
            <p className="text-sm text-zinc-400 mt-1">{clientUser.email}</p>
            {clientUser.phone && <p className="text-sm text-zinc-500 mt-1">{clientUser.phone}</p>}
            {clientUser.addressLine1 && (
              <p className="text-xs text-zinc-500 mt-3">{clientUser.addressLine1}, {clientUser.city}</p>
            )}
          </div>

          {/* Tier Card */}
          <div className="bg-zinc-900/50 border border-white/5 rounded-2xl p-6">
            <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-500 mb-4">Your Tier</h3>
            <div className="flex items-center gap-3 mb-3">
              <span className={`text-sm px-3 py-1.5 rounded-full border font-semibold ${tierClass}`}>
                <Crown className="inline h-3.5 w-3.5 mr-1.5 -mt-0.5" />
                {clientUser.tier}
              </span>
            </div>
            <p className="text-3xl font-bold text-white">{clientUser.discountPercent}%</p>
            <p className="text-xs text-zinc-500 mt-1">Discount on all items</p>
          </div>

          {/* Order Stats */}
          <div className="bg-zinc-900/50 border border-white/5 rounded-2xl p-6">
            <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-500 mb-4">Orders</h3>
            <p className="text-3xl font-bold text-white">{orders.length}</p>
            <p className="text-xs text-zinc-500 mt-1">Total orders</p>
            <div className="flex gap-4 mt-4">
              <div>
                <p className="text-lg font-semibold text-emerald-400">
                  {orders.filter((o) => o.status === "Shipped").length}
                </p>
                <p className="text-xs text-zinc-500">Shipped</p>
              </div>
              <div>
                <p className="text-lg font-semibold text-amber-400">
                  {orders.filter((o) => o.status === "Processing" || o.status === "Picked").length}
                </p>
                <p className="text-xs text-zinc-500">In Progress</p>
              </div>
            </div>
          </div>
        </div>

        {/* Orders Table */}
        <div className="bg-zinc-900/50 border border-white/5 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/5">
            <h2 className="text-lg font-semibold text-white">Order History</h2>
          </div>
          {ordersLoading ? (
            <div className="p-12 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-emerald-500 mx-auto" />
              <p className="text-sm text-zinc-500 mt-2">Loading orders...</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="p-12 text-center">
              <Package className="h-10 w-10 text-zinc-600 mx-auto mb-3" />
              <p className="text-sm text-zinc-500">No orders yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/5 text-left">
                    <th className="px-6 py-3 text-xs font-medium uppercase tracking-wider text-zinc-500">Order #</th>
                    <th className="px-6 py-3 text-xs font-medium uppercase tracking-wider text-zinc-500">Date</th>
                    <th className="px-6 py-3 text-xs font-medium uppercase tracking-wider text-zinc-500">Status</th>
                    <th className="px-6 py-3 text-xs font-medium uppercase tracking-wider text-zinc-500">Items</th>
                    <th className="px-6 py-3 text-xs font-medium uppercase tracking-wider text-zinc-500 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {orders.map((order) => {
                    const StatusIcon = statusIcons[order.status] || Clock;
                    const statusColor = statusColors[order.status] || statusColors.Draft;
                    return (
                      <tr key={order.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="px-6 py-4 text-sm font-medium text-white">{order.orderNumber}</td>
                        <td className="px-6 py-4 text-sm text-zinc-400">
                          {new Date(order.orderDate).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${statusColor}`}>
                            <StatusIcon className="h-3 w-3" />
                            {order.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-zinc-400">{order.lineCount} items</td>
                        <td className="px-6 py-4 text-sm font-medium text-white text-right">
                          ${order.totalAmount.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
