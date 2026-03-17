"use client";

import { motion } from "framer-motion";
import { 
  HandMetal,
  RefreshCw,
  Save,
  AlertCircle,
  CheckCircle2
} from "lucide-react";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Printer, FileText } from "lucide-react";
import { useState } from "react";
import { useApi } from "@/lib/api";

export default function PickingPage() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const api = useApi();

  const [pickForm, setPickForm] = useState({
    itemSku: "",
    locationCode: "",
    quantity: "",
    orderNumber: "",
    lotNumber: "",
    serialNumber: "",
    notes: ""
  });

  const handlePick = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(null);
    setError(null);
    try {
      const result = await api.post("/apipicking/pick", {
        ...pickForm,
        quantity: parseInt(pickForm.quantity)
      });
      setSuccess(`Item picked successfully! Movement ID: ${result.movementId}`);
      setPickForm({ itemSku: "", locationCode: "", quantity: "", orderNumber: "", lotNumber: "", serialNumber: "", notes: "" });
    } catch (err: any) {
      setError(err.message || "Failed to perform pick");
    } finally {
      setLoading(false);
    }
  };

  const handlePrintPickingList = async () => {
    if (!pickForm.orderNumber) {
      setError("Please enter an Order Number first.");
      return;
    }
    
    // In a real app, we'd fetch the order lines from the API first.
    // For this 'Wiring' phase, we demonstrate the PDF generation with the current item.
    const requestData = {
      orderNumber: pickForm.orderNumber,
      lines: [
        { 
          itemSku: pickForm.itemSku || "PENDING", 
          itemName: "Order Item", 
          locationCode: pickForm.locationCode || "A-01-01", 
          quantity: parseInt(pickForm.quantity) || 1 
        }
      ]
    };

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_WMS_API_URL || 'http://localhost:5242'}/api/apireports/picking-list`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestData)
      });
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `picking_list_${requestData.orderNumber}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
      } else {
        setError("Failed to generate picking list PDF.");
      }
    } catch (err) {
      setError("Error connecting to reporting service.");
    }
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-y-auto overflow-x-hidden pt-8 px-8 pb-12 flex flex-col items-center">
        <div className="w-full max-w-2xl flex flex-col pt-10">
           
          <header className="mb-10 shrink-0">
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
              <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
                <HandMetal className="h-8 w-8 text-amber-400" />
                Order Picking
              </h1>
              <p className="text-muted-foreground mt-2">Pick stock from bin locations to fulfill customer orders.</p>
            </motion.div>
            <div className="flex justify-end -mt-12">
              <Button 
                variant="outline" 
                onClick={handlePrintPickingList}
                className="rounded-xl border-white/10 bg-white/5 gap-2"
              >
                <Printer className="h-4 w-4" />
                Print Picking List
              </Button>
            </div>
          </header>

          {success && (
            <div className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex gap-3 items-center text-emerald-400 shrink-0">
              <CheckCircle2 className="h-5 w-5" />
              <p className="text-sm font-medium">{success}</p>
            </div>
          )}
          
          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex gap-3 items-center text-red-500 shrink-0">
              <AlertCircle className="h-5 w-5" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bento-card relative shadow-2xl p-8"
          >
            <form onSubmit={handlePick} className="space-y-6">
              <div className="space-y-2">
                <Label>Order Number <span className="text-rose-500">*</span></Label>
                <Input required placeholder="e.g. ORD-2026-001" value={pickForm.orderNumber} onChange={e => setPickForm({...pickForm, orderNumber: e.target.value})} className="bg-white/5 border-white/10 text-lg py-6" />
              </div>

              <div className="grid grid-cols-2 gap-6 pt-4">
                <div className="space-y-2">
                  <Label>Item SKU <span className="text-rose-500">*</span></Label>
                  <Input required placeholder="Scan or Type SKU" value={pickForm.itemSku} onChange={e => setPickForm({...pickForm, itemSku: e.target.value})} className="bg-white/5 border-white/10" />
                </div>
                <div className="space-y-2">
                  <Label>Pick From Location <span className="text-rose-500">*</span></Label>
                  <Input required placeholder="e.g. A-01-01" value={pickForm.locationCode} onChange={e => setPickForm({...pickForm, locationCode: e.target.value})} className="bg-white/5 border-white/10" />
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-6">
                <div className="space-y-2">
                  <Label>Quantity <span className="text-rose-500">*</span></Label>
                  <Input type="number" required min="1" value={pickForm.quantity} onChange={e => setPickForm({...pickForm, quantity: e.target.value})} className="bg-white/5 border-white/10" />
                </div>
                <div className="space-y-2">
                  <Label>Lot Number</Label>
                  <Input placeholder="Optional" value={pickForm.lotNumber} onChange={e => setPickForm({...pickForm, lotNumber: e.target.value})} className="bg-white/5 border-white/10" />
                </div>
                <div className="space-y-2">
                  <Label>Serial Number</Label>
                  <Input placeholder="Optional" value={pickForm.serialNumber} onChange={e => setPickForm({...pickForm, serialNumber: e.target.value})} className="bg-white/5 border-white/10" />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Notes</Label>
                <Input placeholder="Any pick notes or exceptions..." value={pickForm.notes} onChange={e => setPickForm({...pickForm, notes: e.target.value})} className="bg-white/5 border-white/10" />
              </div>

              <div className="pt-4">
                <Button type="submit" disabled={loading} className="w-full h-14 bg-amber-600 hover:bg-amber-700 text-white text-lg font-bold rounded-xl shadow-lg shadow-amber-600/20">
                  {loading ? <RefreshCw className="h-6 w-6 animate-spin mr-2" /> : <Save className="h-6 w-6 mr-2" />}
                  Confirm Pick
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
