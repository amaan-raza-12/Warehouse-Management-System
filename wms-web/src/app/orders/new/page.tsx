"use client";

import { motion, AnimatePresence } from "framer-motion";
import { 
  ArrowLeft,
  Plus,
  Trash2,
  Package,
  ShoppingCart,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronRight,
  ClipboardList,
  User,
  Search,
  UserPlus,
  ChevronDown,
  X
} from "lucide-react";
import { QuickAddCustomerDialog } from "@/components/customers/QuickAddCustomerDialog";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useEffect, useState, useRef } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useApi } from "@/lib/api";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface Customer {
  id: number;
  name: string;
}

interface OrderLine {
  itemSku: string;
  quantity: number;
  unitPrice: number;
  discount: number;
}

export default function NewOrderPage() {
  const router = useRouter();
  const api = useApi();
  
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isLoading: isAuthLoading } = useAuth();

  // Form State
  const [customerId, setCustomerId] = useState<string>("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [warehouseId, setWarehouseId] = useState<string>("1");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<OrderLine[]>([]);
  
  // Data State
  const [customers, setCustomers] = useState<Customer[]>([]);

  // Line Item Draft
  const [draftSku, setDraftSku] = useState("");
  const [draftQty, setDraftQty] = useState("1");
  const [draftPrice, setDraftPrice] = useState("0");

  useEffect(() => {
    if (isAuthLoading) return;
    const fetchData = async () => {
      try {
        setLoading(true);
        const custData = await api.get("/apicustomers");
        setCustomers(custData);
      } catch (err) {
        setError("Failed to initialize order dependencies.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [isAuthLoading, api]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const addLine = () => {
    if (!draftSku) return;
    setLines([...lines, {
      itemSku: draftSku,
      quantity: parseFloat(draftQty) || 1,
      unitPrice: parseFloat(draftPrice) || 0,
      discount: 0
    }]);
    setDraftSku("");
    setDraftQty("1");
    setDraftPrice("0");
  };

  const removeLine = (index: number) => {
    setLines(lines.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      setError(null);
      
      const payload = {
        customerId: parseInt(customerId),
        warehouseId: parseInt(warehouseId),
        notes,
        lines: lines.map(l => ({
          itemSku: l.itemSku,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
          discount: l.discount
        }))
      };

      const result = await api.post("/apiorders", payload);
      router.push(`/orders/${result.orderId}`);
    } catch (err: any) {
      setError(err.message || "Failed to create order");
    } finally {
      setSubmitting(false);
    }
  };

  const calculateTotal = () => {
    return lines.reduce((acc, curr) => acc + (curr.quantity * curr.unitPrice), 0);
  };

  if (loading) {
    return (
      <div className="flex h-screen bg-background items-center justify-center flex-col gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-muted-foreground">Preparing workspace...</p>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background overflow-hidden font-sans">
      <Sidebar />
      
      <main className="flex-1 overflow-y-auto overflow-x-hidden pt-8 px-8 pb-12 flex flex-col items-center">
        <div className="w-full max-w-4xl">
          <header className="mb-10 flex items-center justify-between shrink-0">
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
              <Link href="/orders" className="flex items-center gap-2 text-primary hover:text-primary/80 transition-colors mb-2 text-sm font-semibold">
                <ArrowLeft className="h-4 w-4" />
                Back to List
              </Link>
              <h1 className="text-4xl font-extrabold tracking-tight text-white flex items-center gap-3">
                <ShoppingCart className="h-10 w-10 text-primary" />
                Create New Order
              </h1>
            </motion.div>

            {/* Step Indicator */}
            <div className="flex items-center gap-3">
              {[1, 2, 3].map((s) => (
                <div key={s} className="flex items-center">
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-500 ${
                    step === s ? 'bg-primary text-black scale-110 shadow-lg shadow-primary/20' : 
                    step > s ? 'bg-emerald-500 text-white' : 'bg-white/5 text-muted-foreground border border-white/10'
                  }`}>
                    {step > s ? <CheckCircle2 className="h-4 w-4" /> : s}
                  </div>
                  {s < 3 && <div className={`w-8 h-px bg-white/10 mx-1 ${step > s ? 'bg-emerald-500' : ''}`} />}
                </div>
              ))}
            </div>
          </header>

          {error && (
            <div className="mb-8 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex gap-3 items-center text-rose-500 animate-in fade-in slide-in-from-top-4">
              <AlertCircle className="h-5 w-5" />
              <p className="text-sm font-medium">{error}</p>
            </div>
          )}

          <div className="min-h-[500px]">
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div className="bento-card p-8 space-y-8">
                    <div className="grid grid-cols-2 gap-8">
                      <div className="space-y-3">
                        <label className="text-sm font-bold text-muted-foreground flex items-center justify-between gap-2 uppercase tracking-widest">
                          <span className="flex items-center gap-2">
                            <User className="h-4 w-4 text-primary" />
                            Target Customer
                          </span>
                          <button 
                            type="button"
                            onClick={() => setIsQuickAddOpen(true)}
                            className="text-[10px] bg-primary/10 text-primary px-2 py-1 rounded-md hover:bg-primary/20 transition-colors uppercase font-bold"
                          >
                            + Quick Add
                          </button>
                        </label>
                        
                        <div className="relative" ref={dropdownRef}>
                          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
                            <Search className="h-4 w-4" />
                          </div>
                          <input 
                            type="text"
                            placeholder="Search or select customer..."
                            value={customerId ? (customers.find(c => c.id.toString() === customerId)?.name || "") : customerSearch}
                            onChange={(e) => {
                              setCustomerSearch(e.target.value);
                              setDropdownOpen(true);
                              if (customerId) setCustomerId(""); 
                            }}
                            onFocus={() => {
                              setDropdownOpen(true);
                              if (customerId) {
                                setCustomerSearch(""); 
                                setCustomerId("");
                              }
                            }}
                            className="w-full h-12 pl-11 pr-10 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all font-medium"
                          />
                          
                          <div className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground flex items-center gap-2">
                            {customerId && (
                              <button 
                                type="button"
                                onClick={() => {
                                  setCustomerId("");
                                  setCustomerSearch("");
                                  setDropdownOpen(true);
                                }}
                                className="p-1 hover:bg-white/10 rounded-lg transition-colors"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            )}
                            <ChevronDown className={`h-4 w-4 transition-transform ${dropdownOpen ? "rotate-180" : ""}`} />
                          </div>

                          {/* Search Results Dropdown */}
                          {!customerId && dropdownOpen && (
                            <AnimatePresence>
                              <motion.div 
                                initial={{ opacity: 0, y: -5 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -5 }}
                                className="absolute z-50 left-0 right-0 mt-2 max-h-[250px] overflow-y-auto rounded-xl bg-zinc-900 border border-white/10 shadow-2xl p-1 scrollbar-thin"
                              >
                                {customers
                                  .filter(c => c.name.toLowerCase().includes(customerSearch.toLowerCase()))
                                  .map(c => (
                                    <button
                                      type="button"
                                      key={c.id}
                                      onClick={() => {
                                        setCustomerId(c.id.toString());
                                        setCustomerSearch("");
                                        setDropdownOpen(false);
                                      }}
                                      className="w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/5 text-left text-sm transition-colors group"
                                    >
                                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold group-hover:bg-primary group-hover:text-black transition-colors uppercase">
                                        {c.name[0]}
                                      </div>
                                      <span className="font-medium">{c.name}</span>
                                    </button>
                                  ))}
                                
                                {customers.filter(c => c.name.toLowerCase().includes(customerSearch.toLowerCase())).length === 0 && (
                                  <div className="px-4 py-8 text-center">
                                    <UserPlus className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-30" />
                                    <p className="text-sm text-muted-foreground mb-4 font-medium italic">No customer found</p>
                                    <Button 
                                      type="button"
                                      size="sm" 
                                      variant="outline" 
                                      onClick={() => setIsQuickAddOpen(true)}
                                      className="border-primary/50 text-white hover:bg-primary hover:text-black hover:border-primary"
                                    >
                                      Add "{customerSearch}" as New?
                                    </Button>
                                  </div>
                                )}
                              </motion.div>
                            </AnimatePresence>
                          )}
                        </div>
                      </div>
                  </div>

                    <div className="space-y-3">
                      <label className="text-sm font-bold text-muted-foreground flex items-center gap-2 uppercase tracking-widest">
                        <ClipboardList className="h-4 w-4 text-primary" />
                        Internal Notes
                      </label>
                      <textarea 
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Special instructions or internal reference..."
                        className="w-full h-32 rounded-xl bg-white/5 border border-white/10 text-white p-4 focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-4">
                    <Button 
                      onClick={() => setStep(2)} 
                      disabled={!customerId}
                      className="h-12 px-8 rounded-xl bg-primary text-black font-bold gap-2 hover:bg-primary/90"
                    >
                      Add Items
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div className="bento-card overflow-hidden flex flex-col min-h-[400px]">
                    <div className="p-4 bg-white/5 border-b border-white/10 flex items-center gap-4">
                      <div className="flex-1 relative">
                        <Package className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input 
                          placeholder="Item SKU..." 
                          value={draftSku}
                          onChange={(e) => setDraftSku(e.target.value)}
                          className="bg-zinc-950/50 border-white/10 pl-10"
                        />
                      </div>
                      <Input 
                        type="number" 
                        placeholder="Qty" 
                        value={draftQty}
                        onChange={(e) => setDraftQty(e.target.value)}
                        className="w-24 bg-zinc-950/50 border-white/10" 
                      />
                      <Input 
                        type="number" 
                        placeholder="Price" 
                        value={draftPrice}
                        onChange={(e) => setDraftPrice(e.target.value)}
                        className="w-24 bg-zinc-950/50 border-white/10" 
                      />
                      <Button onClick={addLine} size="icon" variant="secondary" className="bg-primary/10 text-primary hover:bg-primary/20">
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="flex-1 overflow-auto max-h-[400px] custom-scrollbar">
                      <Table>
                        <TableHeader>
                          <TableRow className="border-white/10 bg-zinc-900/50">
                            <TableHead>SKU</TableHead>
                            <TableHead className="text-right">Quantity</TableHead>
                            <TableHead className="text-right">Unit Price</TableHead>
                            <TableHead className="text-right">Line Total</TableHead>
                            <TableHead className="w-10"></TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {lines.map((line, idx) => (
                            <TableRow key={idx} className="border-white/5 group">
                              <TableCell className="font-mono text-white">{line.itemSku}</TableCell>
                              <TableCell className="text-right text-white font-medium">{line.quantity}</TableCell>
                              <TableCell className="text-right text-muted-foreground">${line.unitPrice.toFixed(2)}</TableCell>
                              <TableCell className="text-right font-bold text-emerald-400">
                                ${(line.quantity * line.unitPrice).toFixed(2)}
                              </TableCell>
                              <TableCell>
                                <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  onClick={() => removeLine(idx)}
                                  className="h-8 w-8 text-muted-foreground hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                      {lines.length === 0 && (
                        <div className="flex flex-col items-center justify-center p-12 text-muted-foreground opacity-50">
                          <Package className="h-12 w-12 mb-2" />
                          <p>No items added yet.</p>
                        </div>
                      )}
                    </div>

                    <div className="p-4 bg-zinc-950 border-t border-white/10 flex justify-end items-center gap-4">
                      <div className="text-sm text-muted-foreground">Est. Total</div>
                      <div className="text-2xl font-bold text-primary">${calculateTotal().toFixed(2)}</div>
                    </div>
                  </div>

                  <div className="flex justify-between pt-4">
                    <Button variant="outline" onClick={() => setStep(1)} className="h-12 rounded-xl border-white/10 hover:bg-white/5">
                      Back to Basics
                    </Button>
                    <Button 
                      onClick={() => setStep(3)} 
                      disabled={lines.length === 0}
                      className="h-12 px-8 rounded-xl bg-primary text-black font-bold gap-2 hover:bg-primary/90 shadow-lg shadow-primary/10"
                    >
                      Final Review
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="space-y-8"
                >
                  <div className="grid grid-cols-3 gap-8">
                    <div className="col-span-1 space-y-6">
                      <div className="bento-card p-6 space-y-4 shadow-xl">
                        <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Order Summary</h4>
                        <div className="space-y-4">
                          <div className="p-3 rounded-xl bg-white/5 border border-white/5">
                            <div className="text-xs text-muted-foreground mb-1 uppercase tracking-tight">Customer</div>
                            <div className="text-white font-bold">{customers.find(c => c.id.toString() === customerId)?.name}</div>
                          </div>
                        </div>
                      </div>

                      <div className="bento-card p-6 bg-gradient-to-br from-emerald-500/10 to-transparent border-emerald-500/20 shadow-xl">
                         <div className="text-xs text-emerald-500 font-bold uppercase tracking-widest mb-2">Final Amount</div>
                         <div className="text-4xl font-extrabold text-white">${calculateTotal().toFixed(2)}</div>
                         <div className="text-xs text-muted-foreground mt-2 italic">Including all {lines.length} items</div>
                      </div>
                    </div>

                    <div className="col-span-2 bento-card p-6 shadow-2xl relative overflow-hidden flex flex-col">
                      <div className="absolute top-0 right-0 h-32 w-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-3xl" />
                      <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">Review Items</h4>
                      <div className="flex-1 overflow-auto custom-scrollbar">
                        {lines.map((l, i) => (
                          <div key={i} className="flex items-center justify-between py-3 border-b border-white/5 last:border-0">
                            <div>
                              <div className="font-mono font-bold text-white">{l.itemSku}</div>
                              <div className="text-xs text-muted-foreground">Qty: {l.quantity} × ${l.unitPrice.toFixed(2)}</div>
                            </div>
                            <div className="font-bold text-white">${(l.quantity * l.unitPrice).toFixed(2)}</div>
                          </div>
                        ))}
                      </div>
                      <div className="pt-6 mt-4">
                        <label className="text-xs font-bold uppercase text-muted-foreground mb-2 block">Quick Note</label>
                        <p className="text-white text-sm italic opacity-70">
                          {notes || "No special instructions provided."}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between pt-4">
                    <Button variant="outline" onClick={() => setStep(2)} className="h-12 rounded-xl border-white/10 hover:bg-white/5" disabled={submitting}>
                      Modify Items
                    </Button>
                    <Button 
                      onClick={handleSubmit} 
                      disabled={submitting}
                      className="h-12 px-10 rounded-xl bg-emerald-500 text-white font-bold gap-2 hover:bg-emerald-400 shadow-xl shadow-emerald-500/20"
                    >
                      {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle2 className="h-5 w-5" />}
                      Place Order
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>
      {/* Quick Add Dialog */}
      <QuickAddCustomerDialog 
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
        initialName={customerSearch}
        onSuccess={(customer) => {
          setCustomers(prev => [...prev, customer]);
          setCustomerId(customer.id.toString());
          setCustomerSearch("");
          setDropdownOpen(false);
        }}
      />
    </div>
  );
}
