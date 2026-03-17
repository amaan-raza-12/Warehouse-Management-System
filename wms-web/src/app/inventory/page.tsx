"use client";

import { motion } from "framer-motion";
import { 
  Package, 
  Search,
  AlertCircle,
  RefreshCw,
  Filter,
  ArrowRightLeft,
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

interface ApiStockDto {
  itemSku: string;
  itemName: string;
  locationCode: string;
  availableQuantity: number;
  quantityReserved: number;
  locationId: number;
}

export default function InventoryPage() {
  const [stock, setStock] = useState<ApiStockDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const api = useApi();
  const { isLoading: isAuthLoading } = useAuth();

  const fetchStock = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.get("/apiinventory");
      setStock(data);
    } catch (err: any) {
      setError(err.message || "Failed to load inventory");
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    if (!isAuthLoading) {
      fetchStock();
    }
  }, [fetchStock, isAuthLoading]);

  const filteredStock = stock.filter(item => 
    item.itemSku.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.itemName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.locationCode.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar />
      
      <main className="flex-1 overflow-y-auto overflow-x-hidden pt-8 px-8 pb-12 flex flex-col">
        <header className="mb-10 flex items-center justify-between shrink-0">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <h1 className="text-3xl font-bold tracking-tight">Live Inventory</h1>
            <div className="text-muted-foreground flex items-center gap-2">
              Real-time stock levels across all warehouse locations.
              <span className="text-xs border border-white/10 bg-white/5 px-2 py-0.5 rounded-full flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Sync
              </span>
            </div>
          </motion.div>
          
          <div className="flex items-center gap-4">
            <Button 
              variant="outline" 
              size="icon" 
              onClick={fetchStock} 
              disabled={loading}
              className="h-10 w-10 rounded-xl bg-white/5 border-white/10"
              title="Refresh Data"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-muted-foreground' : ''}`} />
            </Button>
            
            <div className="relative w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input 
                placeholder="Search SKU, Name, or Location..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 rounded-xl bg-white/5 pl-10 pr-10 ring-1 ring-white/10"
              />
              <Filter className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/50" />
            </div>
            
            <Button className="h-10 gap-2 rounded-xl bg-primary px-6 font-semibold shadow-lg shadow-primary/20 hover:bg-primary/90">
              <ArrowRightLeft className="h-4 w-4" />
              Stock Adjustment
            </Button>
            
            <a href={`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5232/api"}/reports/inventory/export`} download>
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
            <Button variant="outline" size="sm" onClick={fetchStock} className="ml-auto text-red-500 border-red-500/50 hover:bg-red-500/10">Retry</Button>
          </div>
        )}

        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="bento-card flex-1 flex flex-col min-h-0 relative"
        >
          {loading ? (
            <div className="flex items-center justify-center flex-col gap-4 text-muted-foreground p-12 custom-scrollbar">
              <div className="space-y-4 w-full max-w-3xl animate-pulse">
                <div className="h-10 bg-white/5 rounded-md w-full" />
                <div className="h-16 bg-white/5 rounded-md w-full" />
                <div className="h-16 bg-white/5 rounded-md w-full" />
                <div className="h-16 bg-white/5 rounded-md w-full" />
              </div>
            </div>
          ) : filteredStock.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-6 text-muted-foreground">
              <Package className="h-12 w-12 mb-4 opacity-20" />
              <h3 className="text-lg font-medium text-white mb-1">No stock found</h3>
              <p className="text-sm max-w-sm">
                There is currently no inventory in the warehouse, or no items match your search.
              </p>
            </div>
          ) : (
            <div className="overflow-auto custom-scrollbar flex-1 rounded-md border border-white/5">
              <Table>
                <TableHeader className="bg-zinc-900/50 sticky top-0 z-10 backdrop-blur-sm">
                  <TableRow className="hover:bg-transparent border-white/10">
                    <TableHead className="w-[120px]">Location</TableHead>
                    <TableHead className="w-[120px]">SKU</TableHead>
                    <TableHead className="min-w-[200px]">Item Name</TableHead>
                    <TableHead className="text-right">Available</TableHead>
                    <TableHead className="text-right">Reserved</TableHead>
                    <TableHead className="text-right">Total Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStock.map((item, idx) => (
                    <TableRow key={`${item.locationId}-${item.itemSku}-${idx}`} className="border-white/5 hover:bg-white/5">
                      <TableCell>
                        <Badge variant="outline" className="font-mono bg-indigo-500/10 text-indigo-400 border-indigo-500/20">
                          {item.locationCode}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono font-medium text-white">{item.itemSku}</TableCell>
                      <TableCell className="font-medium text-white">{item.itemName}</TableCell>
                      
                      <TableCell className="text-right">
                        <span className={`font-semibold ${item.availableQuantity > 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {item.availableQuantity.toLocaleString()}
                        </span>
                      </TableCell>
                      
                      <TableCell className="text-right">
                        <span className="text-amber-500/80 font-medium">
                          {item.quantityReserved > 0 ? item.quantityReserved.toLocaleString() : "-"}
                        </span>
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="flex flex-col items-end">
                          <span className="font-bold text-white">
                            {(item.availableQuantity + item.quantityReserved).toLocaleString()}
                          </span>
                          <span className="text-xs text-muted-foreground">In Bin</span>
                        </div>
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
