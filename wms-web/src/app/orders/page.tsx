"use client";

import { motion } from "framer-motion";
import { 
  ShoppingCart, 
  Search,
  Plus,
  Loader2,
  AlertCircle,
  RefreshCw,
  Filter,
  Eye,
  Calendar,
  Download
} from "lucide-react";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState, useCallback } from "react";
import { useApi } from "@/lib/api";
import { useAuth } from "@/components/providers/AuthProvider";
import Link from "next/link";

interface OrderDto {
  id: number;
  orderNumber: string;
  customerName: string;
  orderDate: string;
  status: string;
  totalAmount: number;
  lineCount: number;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const api = useApi();
  const { isLoading: isAuthLoading } = useAuth();

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.get("/apiorders");
      setOrders(data);
    } catch (err: any) {
      setError(err.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    if (!isAuthLoading) {
      fetchOrders();
    }
  }, [fetchOrders, isAuthLoading]);

  const filteredOrders = orders.filter(order => 
    order.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
    order.customerName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed': return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
      case 'picking': return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
      case 'shipped': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'pending': return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      case 'cancelled': return 'bg-rose-500/10 text-rose-500 border-rose-500/20';
      default: return 'bg-white/5 text-muted-foreground border-white/10';
    }
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar />
      
      <main className="flex-1 overflow-y-auto overflow-x-hidden pt-8 px-8 pb-12 flex flex-col">
        <header className="mb-10 flex items-center justify-between shrink-0">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <h1 className="text-3xl font-bold tracking-tight text-white">Order Management</h1>
            <p className="text-muted-foreground">Monitor and process customer inbound/outbound requests.</p>
          </motion.div>
          
          <div className="flex items-center gap-4">
            <Button 
              variant="outline" 
              size="icon" 
              onClick={fetchOrders} 
              disabled={loading}
              className="h-10 w-10 rounded-xl bg-white/5 border-white/10 text-white"
              title="Refresh Data"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-muted-foreground' : ''}`} />
            </Button>
            
            <div className="relative w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input 
                placeholder="Search Order # or Customer..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 rounded-xl bg-white/5 pl-10 ring-1 ring-white/10 text-white"
              />
            </div>
            
            <Link href="/orders/new">
              <Button className="h-10 gap-2 rounded-xl bg-primary px-6 font-semibold shadow-lg shadow-primary/20 hover:bg-primary/90">
                <Plus className="h-4 w-4" />
                New Order
              </Button>
            </Link>
            
            <a href={`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5232/api"}/reports/orders/export`} download>
              <Button className="h-10 gap-2 rounded-xl bg-indigo-600 px-6 font-semibold shadow-lg shadow-indigo-600/20 hover:bg-indigo-700">
                <Download className="h-4 w-4" />
                Export CSV
              </Button>
            </a>
          </div>
        </header>

        {error && (
          <div className="mb-8 p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex gap-3 items-center text-red-500 shrink-0">
            <AlertCircle className="h-5 w-5" />
            <p className="text-sm">{error}</p>
            <Button variant="outline" size="sm" onClick={fetchOrders} className="ml-auto text-red-500 border-red-500/50 hover:bg-red-500/10">Retry</Button>
          </div>
        )}

        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="bento-card flex-1 flex flex-col min-h-0 relative shadow-2xl shadow-indigo-500/5"
        >
          <div className="flex items-center justify-between p-4 border-b border-white/5 bg-zinc-900/40 rounded-t-2xl">
            <div className="flex gap-2">
              <Badge variant="secondary" className="bg-primary/10 text-primary hover:bg-primary/20 cursor-pointer">All Orders</Badge>
              <Badge variant="outline" className="text-muted-foreground hover:text-white cursor-pointer border-white/5">Pending</Badge>
              <Badge variant="outline" className="text-muted-foreground hover:text-white cursor-pointer border-white/5">Picking</Badge>
              <Badge variant="outline" className="text-muted-foreground hover:text-white cursor-pointer border-white/5">Completed</Badge>
            </div>
            <div className="text-xs text-muted-foreground font-mono">
              Count: {filteredOrders.length}
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center flex-1 flex-col gap-4 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin" />
              <p className="text-sm">Fetching orders...</p>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-6 text-muted-foreground">
              <ShoppingCart className="h-12 w-12 mb-4 opacity-20" />
              <h3 className="text-lg font-medium text-white mb-1">No orders found</h3>
              <p className="text-sm max-w-sm">
                Start by creating your first order to track warehouse fulfillment.
              </p>
            </div>
          ) : (
            <div className="overflow-auto custom-scrollbar flex-1">
              <Table>
                <TableHeader className="bg-zinc-950/20 sticky top-0 z-10 backdrop-blur-md">
                  <TableRow className="hover:bg-transparent border-white/10">
                    <TableHead className="w-[150px]">Order Number</TableHead>
                    <TableHead className="w-[180px]">Order Date</TableHead>
                    <TableHead className="min-w-[200px]">Customer</TableHead>
                    <TableHead className="text-center">Lines</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="w-[80px] text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.map((order) => (
                    <TableRow key={order.id} className="border-white/5 hover:bg-white/5 group transition-colors">
                      <TableCell className="font-mono font-bold text-primary group-hover:underline">
                        <Link href={`/orders/${order.id}`}>
                          {order.orderNumber}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-muted-foreground text-sm">
                          <Calendar className="h-3.5 w-3.5 shrink-0" />
                          {new Date(order.orderDate).toLocaleDateString()}
                        </div>
                      </TableCell>
                      <TableCell className="font-medium text-white">{order.customerName}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className="bg-white/5 border-white/10 text-muted-foreground">
                          {order.lineCount}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono text-emerald-400 font-semibold">
                        ${order.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={`capitalize font-semibold border-transparent ${getStatusColor(order.status)}`}>
                          {order.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center px-0">
                        <Link href={`/orders/${order.id}`}>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-white rounded-lg">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
