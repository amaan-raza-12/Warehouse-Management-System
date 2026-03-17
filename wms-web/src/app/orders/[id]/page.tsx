"use client";

import { motion } from "framer-motion";
import { 
  ArrowLeft,
  Loader2,
  AlertCircle,
  Package,
  Calendar,
  User,
  MapPin,
  ClipboardList,
  ChevronRight,
  Printer,
  Truck
} from "lucide-react";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useEffect, useState, use } from "react";
import { useApi } from "@/lib/api";
import Link from "next/link";

interface OrderLine {
  id: number;
  itemSku: string;
  itemName?: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  lineTotal: number;
}

interface OrderDetail {
  id: number;
  orderNumber: string;
  customerName?: string;
  customer?: { id: number; name: string; email: string; address: string };
  warehouseId: number;
  status: string;
  orderDate: string;
  totalAmount: number;
  notes?: string;
  orderLines: OrderLine[];
}

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const orderId = resolvedParams.id;
  
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const api = useApi();

  const fetchOrder = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.get(`/apiorders/${orderId}`);
      setOrder(data);
    } catch (err: any) {
      setError(err.message || "Failed to load order details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [orderId]);

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'completed': return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
      case 'picking': return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
      case 'shipped': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'pending': return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      case 'cancelled': return 'bg-rose-500/10 text-rose-500 border-rose-500/20';
      default: return 'bg-white/5 text-muted-foreground border-white/10';
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen bg-background overflow-hidden">
        <Sidebar />
        <main className="flex-1 flex items-center justify-center flex-col gap-4">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-muted-foreground animate-pulse">Retrieving order details...</p>
        </main>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex h-screen bg-background overflow-hidden">
        <Sidebar />
        <main className="flex-1 flex items-center justify-center p-8">
          <div className="text-center max-w-md">
            <AlertCircle className="h-12 w-12 text-rose-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-white mb-2">Error Loading Order</h2>
            <p className="text-muted-foreground mb-6">{error || "Order not found or backend unreachable."}</p>
            <Link href="/orders">
              <Button className="rounded-xl">Back to Orders</Button>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar />
      
      <main className="flex-1 overflow-y-auto overflow-x-hidden pt-8 px-8 pb-12 flex flex-col">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6 shrink-0">
          <Link href="/orders" className="hover:text-white transition-colors">Orders</Link>
          <ChevronRight className="h-4 w-4" />
          <span className="text-white font-medium">{order.orderNumber}</span>
        </div>

        <header className="mb-8 flex items-start justify-between shrink-0">
          <div>
            <div className="flex items-center gap-4 mb-2">
              <h1 className="text-4xl font-extrabold tracking-tight text-white">{order.orderNumber}</h1>
              <Badge variant="outline" className={`capitalize py-1 px-3 text-sm font-bold border-transparent ${getStatusColor(order.status)}`}>
                {order.status}
              </Badge>
            </div>
            <div className="flex items-center gap-6 text-muted-foreground">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                <span>{new Date(order.orderDate).toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4" />
                <span>{order.orderLines.length} Items</span>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" className="rounded-xl bg-white/5 border-white/10 gap-2">
              <Printer className="h-4 w-4" />
              Print Label
            </Button>
            {order.status.toLowerCase() === 'pending' && (
              <Button className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white gap-2 shadow-lg shadow-indigo-600/20">
                <Truck className="h-4 w-4" />
                Start Picking
              </Button>
            )}
          </div>
        </header>

        <div className="grid grid-cols-3 gap-8 flex-1 min-h-0">
          {/* Order Details Column */}
          <div className="col-span-2 flex flex-col gap-8 min-h-0">
            {/* Items Table Card */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bento-card flex-1 flex flex-col min-h-0 shadow-xl overflow-hidden"
            >
              <div className="p-4 border-b border-white/5 flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-primary" />
                <h3 className="font-bold text-white">Line Items</h3>
              </div>
              
              <div className="flex-1 overflow-auto custom-scrollbar">
                <Table>
                  <TableHeader className="bg-zinc-900/50 sticky top-0 z-10 backdrop-blur-md">
                    <TableRow className="hover:bg-transparent border-white/10">
                      <TableHead>SKU</TableHead>
                      <TableHead className="min-w-[200px]">Product</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Unit Price</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {order.orderLines.map((line) => (
                      <TableRow key={line.id} className="border-white/5 hover:bg-white/5 transition-colors">
                        <TableCell className="font-mono font-bold text-white">{line.itemSku}</TableCell>
                        <TableCell className="text-white">{line.itemName || "Standard SKU Product"}</TableCell>
                        <TableCell className="text-right font-semibold text-white">{line.quantity}</TableCell>
                        <TableCell className="text-right text-muted-foreground">${line.unitPrice.toFixed(2)}</TableCell>
                        <TableCell className="text-right font-mono font-bold text-emerald-400">
                          ${line.lineTotal.toFixed(2)}
                        </TableCell>
                      </TableRow>
                    ))}
                    {order.orderLines.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-12 text-muted-foreground italic">
                          No items found in this order.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              <div className="p-6 bg-zinc-900/40 border-t border-white/5">
                <div className="flex flex-col items-end gap-2">
                  <div className="flex justify-between w-64 text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="text-white font-medium">${order.totalAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between w-64 text-lg font-bold">
                    <span className="text-white">Order Total</span>
                    <span className="text-primary">${order.totalAmount.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Notes Section */}
            {order.notes && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bento-card p-6 border-white/10"
              >
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
                  <User className="h-3.5 w-3.5" />
                  Additional Notes
                </h4>
                <p className="text-white italic leading-relaxed text-sm">
                  &quot;{order.notes}&quot;
                </p>
              </motion.div>
            )}
          </div>

          {/* Customer & Sidebar Column */}
          <div className="flex flex-col gap-6">
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bento-card p-6 flex flex-col gap-6"
            >
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-4">Customer Info</h4>
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20">
                    <User className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <div className="font-bold text-white text-lg">{order.customerName || order.customer?.name}</div>
                    <div className="text-sm text-muted-foreground">{order.customer?.email || "customer@example.com"}</div>
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-white/5">
                <div className="flex gap-3">
                  <MapPin className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <div className="text-muted-foreground font-medium mb-1 uppercase text-[10px] tracking-widest">Shipping Address</div>
                    <div className="text-white leading-relaxed">
                      {order.customer?.address || "123 Logistics Way, Suite 400\nFulfillment Center, TX 75001"}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="bento-card p-6 bg-gradient-to-br from-indigo-500/5 to-purple-500/5"
            >
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-4">Internal Tracking</h4>
              <div className="space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Internal ID</span>
                  <span className="font-mono text-white">#WMS-{order.id.toString().padStart(6, '0')}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Sync Source</span>
                  <span className="text-emerald-500 font-medium">Headless API v1</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Last Modified</span>
                  <span className="text-white">Just now</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  );
}
