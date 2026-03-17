"use client";

import { motion, AnimatePresence } from "framer-motion";
import { 
  Package, 
  ShoppingCart, 
  TrendingUp, 
  AlertCircle,
  Search,
  Loader2,
  RefreshCw,
  Zap,
  Activity,
  DollarSign
} from "lucide-react";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { StatCard } from "@/components/dashboard/StatCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useEffect, useState, useCallback, useRef } from "react";
import { useApi } from "@/lib/api";
import { useRealtime } from "@/hooks/useRealtime";
import { useTenant } from "@/components/providers/TenantProvider";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { formatCurrency, formatDateEST } from "@/lib/utils";

interface ActivityGraphPoint {
  date: string;
  orderCount: number;
  revenue: number;
}

interface AnalyticsData {
  ordersToday: number;
  revenueToday: number;
  itemsSoldToday: number;
  activityGraph: ActivityGraphPoint[];
}

interface DashboardKpis {
  totalItems: number;
  activeItems: number;
  totalSKUs: number;
  totalStockValue: number;
  stockLocations: number;
  recentMovementsCount: number;
  lowStockAlerts: Array<{
    itemSku: string;
    itemName: string;
    locationCode: string;
    availableQuantity: number;
  }>;
  lastRefreshUtc: string;
}

export default function Dashboard() {
  const [kpis, setKpis] = useState<DashboardKpis | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [liveFlash, setLiveFlash] = useState(false);
  const isFirstLoad = useRef(true);
  const api = useApi();
  const { tenantId } = useTenant();

  const fetchData = useCallback(async () => {
    try {
      if (isFirstLoad.current) setLoading(true);
      setError(null);
      
      const [kpiData, analyticsData] = await Promise.all([
        api.get("/apidashboard/kpis"),
        api.get("/apianalytics/dashboard")
      ]);
      
      setKpis(kpiData);
      setAnalytics(analyticsData);

      // Show a flash indicator on live updates (skip the initial load)
      if (!isFirstLoad.current) {
        setLiveFlash(true);
        setTimeout(() => setLiveFlash(false), 2000);
      }
      isFirstLoad.current = false;
    } catch (err: any) {
      setError(err.message || "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Live updates: re-fetch data when relevant tables change
  useRealtime({ table: "Movements", filter: `tenant_id=eq.${tenantId}`, onDataChange: fetchData });
  useRealtime({ table: "Stock", filter: `tenant_id=eq.${tenantId}`, onDataChange: fetchData });
  useRealtime({ table: "Orders", filter: `tenant_id=eq.${tenantId}`, onDataChange: fetchData });

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar />
      
      <main className="flex-1 overflow-y-auto overflow-x-hidden pt-8 px-8 pb-12">
        <header className="mb-10 flex items-center justify-between">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <h1 className="text-3xl font-bold tracking-tight">Main Dashboard</h1>
            <div className="text-muted-foreground flex items-center gap-2">
              Welcome back, here&apos;s your live overview.
              {kpis && (
                <span className="text-xs border border-white/10 bg-white/5 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse inline-block" />
                  Live
                </span>
              )}
              <AnimatePresence>
                {liveFlash && (
                  <motion.span
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    className="text-xs text-emerald-400 flex items-center gap-1 font-medium"
                  >
                    <Zap className="h-3 w-3" />
                    Updated just now
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
          
          <div className="flex items-center gap-4">
            <Button 
              variant="outline" 
              size="icon" 
              onClick={fetchData} 
              disabled={loading}
              className="h-10 w-10 rounded-xl bg-white/5 border-white/10"
              title="Refresh Data"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-muted-foreground' : ''}`} />
            </Button>
            <div className="relative w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input 
                placeholder="Search orders, items..." 
                className="h-10 rounded-xl bg-white/5 pl-10 ring-1 ring-white/10"
              />
            </div>
            {/* New Receipt button removed as instructed */}
          </div>
        </header>

        {error && (
          <div className="mb-8 p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex gap-3 items-center text-red-500">
            <AlertCircle className="h-5 w-5" />
            <p className="text-sm">{error}. Is the .NET backend running?</p>
            <Button variant="outline" size="sm" onClick={fetchData} className="ml-auto text-red-500 border-red-500/50 hover:bg-red-500/10">Retry</Button>
          </div>
        )}
        
        <div className="grid grid-cols-4 gap-6 mb-6">
          {/* Top Row Stats */}
          <StatCard
            title="Total Stock Value"
            value={loading ? "..." : formatCurrency(kpis?.totalStockValue ?? 0)}
            description={loading ? "Loading..." : `Across ${kpis?.totalSKUs ?? 0} SKUs`}
            icon={Package}
            trend={kpis ? { value: "Live", positive: true } : undefined}
            delay={0.1}
          />
          <StatCard
            title="Recent Movements"
            value={loading ? "..." : kpis?.recentMovementsCount.toString() ?? "0"}
            description={loading ? "Loading..." : "In the last 7 days"}
            icon={ShoppingCart}
            trend={kpis && kpis.recentMovementsCount > 0 ? { value: "Active", positive: true } : undefined}
            delay={0.2}
          />
          <StatCard
            title="Active Locations"
            value={loading ? "..." : kpis?.stockLocations.toString() ?? "0"}
            description="Locations holding stock"
            icon={TrendingUp}
            delay={0.3}
          />
          <StatCard
            title="Low Stock Alerts"
            value={loading ? "..." : kpis?.lowStockAlerts.length.toString() ?? "0"}
            description="Critical items below threshold"
            icon={AlertCircle}
            trend={kpis && kpis.lowStockAlerts.length > 0 ? { value: "Action Needed", positive: false } : undefined}
            delay={0.4}
          />
        </div>

        {/* Analytics Section */}
        <div className="grid grid-cols-3 gap-6 mb-6">
          {/* Today's Sales Metrics */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4 }}
            className="bento-card col-span-1 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border-indigo-500/20"
          >
            <div className="flex items-center gap-2 mb-6 text-indigo-400">
              <Activity className="h-5 w-5" />
              <h3 className="font-semibold text-lg tracking-tight">Today's Sales</h3>
            </div>
            
            <div className="space-y-6">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Total Orders Today</p>
                <div className="text-3xl font-bold tracking-tight text-white">
                  {loading ? "..." : analytics?.ordersToday ?? 0}
                </div>
              </div>
              
              <div>
                <p className="text-sm text-muted-foreground mb-1">Total Revenue Today</p>
                <div className="text-3xl font-bold tracking-tight text-emerald-400 flex items-center">
                  {loading ? "..." : formatCurrency(analytics?.revenueToday ?? 0)}
                </div>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-1">Number of Items Sold</p>
                <div className="text-3xl font-bold tracking-tight text-white">
                  {loading ? "..." : analytics?.itemsSoldToday ?? 0}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Activity Graph */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5 }}
            className="bento-card col-span-2 flex flex-col"
          >
            <h3 className="text-lg font-semibold tracking-tight text-white mb-2">Sales Activity (Last 30 Days)</h3>
            <div className="flex-1 min-h-[250px] w-full mt-4">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : analytics?.activityGraph && analytics.activityGraph.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.activityGraph} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                    <XAxis 
                      dataKey="date" 
                      stroke="#ffffff50" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false} 
                      dy={10} 
                    />
                    <YAxis 
                      yAxisId="left"
                      stroke="#ffffff50" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false} 
                      dx={-10}
                      tickFormatter={(val) => formatCurrency(val)}
                    />
                    <YAxis 
                      yAxisId="right"
                      orientation="right"
                      stroke="#indigo" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false} 
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#09090b', borderColor: '#ffffff20', borderRadius: '12px' }}
                      itemStyle={{ color: '#fff' }}
                    />
                    <Line 
                      yAxisId="left"
                      type="monotone" 
                      dataKey="revenue" 
                      name="Revenue" 
                      stroke="#10b981" 
                      strokeWidth={3} 
                      dot={{ r: 4, fill: '#10b981', strokeWidth: 0 }} 
                      activeDot={{ r: 6, strokeWidth: 2, stroke: '#fff' }} 
                    />
                    <Line 
                      yAxisId="right"
                      type="monotone" 
                      dataKey="orderCount" 
                      name="Orders" 
                      stroke="#6366f1" 
                      strokeWidth={3} 
                      dot={{ r: 4, fill: '#6366f1', strokeWidth: 0 }} 
                      activeDot={{ r: 6, strokeWidth: 2, stroke: '#fff' }} 
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center border border-dashed border-white/10 rounded-2xl">
                  <Activity className="h-8 w-8 text-muted-foreground mb-2 opacity-50" />
                  <p className="text-sm font-medium text-muted-foreground">No recent sales data</p>
                </div>
              )}
            </div>
          </motion.div>
        </div>

        <div className="grid grid-cols-4 gap-6">
          {/* Low Stock Alerts */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.6 }}
            className="bento-card col-span-4 flex flex-col h-[300px]"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold tracking-tight text-white flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-amber-500" />
                Attention Needed
              </h3>
            </div>
            
            <div className="space-y-4 flex-1 overflow-y-auto pr-2 custom-scrollbar">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : kpis?.lowStockAlerts.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center p-6 border border-dashed border-white/10 rounded-2xl">
                  <Package className="h-8 w-8 text-emerald-500 mb-2 opacity-50" />
                  <p className="text-sm font-medium text-emerald-500/80">Stock is healthy</p>
                  <p className="text-xs text-muted-foreground mt-1">No items are currently below their minimum threshold.</p>
                </div>
              ) : (
                kpis?.lowStockAlerts.map((alert, i) => (
                  <div key={`${alert.itemSku}-${i}`} className="flex items-center gap-4 p-3 rounded-2xl hover:bg-white/5 transition-colors border border-transparent hover:border-white/5">
                    <div className="h-10 w-10 rounded-full bg-amber-500/10 flex items-center justify-center border border-amber-500/20">
                      <AlertCircle className="h-5 w-5 text-amber-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">{alert.itemName}</p>
                      <p className="text-xs text-muted-foreground">SKU: {alert.itemSku} • Loc: {alert.locationCode}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-amber-500">{alert.availableQuantity}</div>
                      <div className="text-xs text-muted-foreground">remaining</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
