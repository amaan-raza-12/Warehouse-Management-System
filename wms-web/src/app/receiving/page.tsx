"use client";

import { motion } from "framer-motion";
import { 
  ArrowDownToLine,
  RefreshCw,
  Save,
  AlertCircle,
  CheckCircle2,
  PackagePlus,
  ArrowRightLeft,
  FileSpreadsheet,
  Plus,
  Trash2,
  Info
} from "lucide-react";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useApi } from "@/lib/api";
import { CsvUploader } from "@/components/ui/CsvUploader";
import { SearchComboBox, SearchItem } from "@/components/ui/SearchComboBox";
import { MapPin, Box } from "lucide-react";

interface ReceiveBatchItem {
  id: string; // for React key
  itemSku: string;
  locationCode: string;
  quantity: string;
  lotNumber: string;
  serialNumber: string;
  referenceNumber: string;
  notes: string;
}

interface StockRecord {
  itemSku: string;
  itemName: string;
  locationCode: string;
  availableQuantity: number;
}

export default function ReceivingPage() {
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const api = useApi();
  const { isLoading: isAuthLoading } = useAuth();

  const [items, setItems] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [stockData, setStockData] = useState<StockRecord[]>([]);

  // Manual Batch Form State
  const [batchItems, setBatchItems] = useState<ReceiveBatchItem[]>([]);
  const [newItem, setNewItem] = useState<Omit<ReceiveBatchItem, 'id'>>({
    itemSku: "",
    locationCode: "",
    quantity: "",
    lotNumber: "",
    serialNumber: "",
    referenceNumber: "",
    notes: ""
  });

  // Putaway Form State
  const [putawayForm, setPutawayForm] = useState({
    itemSku: "",
    fromLocationCode: "",
    toLocationCode: "",
    quantity: "",
    lotNumber: "",
    serialNumber: "",
    notes: ""
  });

  // Fetch reference data on mount
  require("react").useEffect(() => {
    if (isAuthLoading) return;
    const fetchData = async () => {
      try {
        const [itemsData, locsData, stockResult] = await Promise.all([
          api.get("/apiitems"),
          api.get("/apilocations"),
          api.get("/apiinventory").catch(() => [])
        ]);
        setItems(itemsData);
        setLocations(locsData);
        setStockData(stockResult || []);
      } catch (err: any) {
        setError("Failed to load reference data: " + err.message);
      } finally {
        setInitialLoading(false);
      }
    };
    fetchData();
  }, [isAuthLoading, api]);

  const itemsOptions: SearchItem[] = items.map(i => ({ value: i.sku || i.itemSku, label: i.sku || i.itemSku, subLabel: i.name || i.itemName }));
  const locationsOptions: SearchItem[] = locations.map(l => ({ value: l.code, label: l.code, subLabel: l.name }));

  // ─── Stock-Aware Filtering for Putaway ───
  // Only show "From Section" options that actually contain the selected SKU
  const fromSectionOptions: SearchItem[] = putawayForm.itemSku
    ? (() => {
        const skuStockLocations = stockData
          .filter(s => s.itemSku === putawayForm.itemSku && s.availableQuantity > 0)
          .map(s => s.locationCode);
        const uniqueCodes = [...new Set(skuStockLocations)];
        return uniqueCodes.map(code => {
          const stockEntry = stockData.find(s => s.locationCode === code && s.itemSku === putawayForm.itemSku);
          return {
            value: code,
            label: code,
            subLabel: `${stockEntry?.availableQuantity ?? 0} units available`
          };
        });
      })()
    : locationsOptions; // If no SKU selected, show all as fallback

  // Items that have stock (for Putaway SKU selector — only show items with available stock)
  const putawayItemOptions: SearchItem[] = (() => {
    const skusWithStock = [...new Set(stockData.filter(s => s.availableQuantity > 0).map(s => s.itemSku))];
    return skusWithStock.map(sku => {
      const item = items.find(i => (i.sku || i.itemSku) === sku);
      const totalQty = stockData.filter(s => s.itemSku === sku).reduce((sum, s) => sum + s.availableQuantity, 0);
      return {
        value: sku,
        label: sku,
        subLabel: item ? `${item.name || item.itemName} (${totalQty} total)` : `${totalQty} total`
      };
    });
  })();

  const handleCsvUpload = async (parsedData: any[]) => {
    setLoading(true);
    setSuccess(null);
    setError(null);
    try {
      // Map CSV rows to DTO
      const payload = parsedData.map(row => ({
        itemSku: row.ItemSku || row.SKU,
        locationCode: row.LocationCode || row.Location,
        quantity: parseInt(row.Quantity || "1"),
        lotNumber: row.LotNumber || row.Lot || null,
        serialNumber: row.SerialNumber || row.Serial || null,
        referenceNumber: row.ReferenceNumber || row.Reference || null,
        notes: row.Notes || null
      })).filter(item => item.itemSku && item.locationCode && !isNaN(item.quantity));

      if (payload.length === 0) throw new Error("No valid items found in CSV. Please check the template format.");

      const result = await api.post("/apireceiving/batch", payload);
      setSuccess(`Successfully received ${result.length} items via CSV batch!`);
      // Refresh stock data after successful receiving
      const freshStock = await api.get("/apiinventory").catch(() => []);
      setStockData(freshStock || []);
    } catch (err: any) {
      setError(err.message || "Failed to process CSV batch");
      throw err; // rethrow to let CsvUploader know it failed
    } finally {
      setLoading(false);
    }
  };

  const handleAddBatchItem = () => {
    if (!newItem.itemSku || !newItem.locationCode || !newItem.quantity) {
      setError("SKU, Section, and Quantity are required to add an item.");
      return;
    }
    setError(null);
    setBatchItems([...batchItems, { ...newItem, id: Math.random().toString(36).substring(7) }]);
    setNewItem({
      itemSku: "", locationCode: "", quantity: "", lotNumber: "", serialNumber: "", referenceNumber: "", notes: ""
    });
  };

  const handleRemoveBatchItem = (id: string) => {
    setBatchItems(batchItems.filter(item => item.id !== id));
  };

  const handleProcessManualBatch = async () => {
    if (batchItems.length === 0) {
      setError("Please add at least one item to the batch.");
      return;
    }
    setLoading(true);
    setSuccess(null);
    setError(null);
    try {
      const payload = batchItems.map(item => ({
        itemSku: item.itemSku,
        locationCode: item.locationCode,
        quantity: parseInt(item.quantity),
        lotNumber: item.lotNumber || null,
        serialNumber: item.serialNumber || null,
        referenceNumber: item.referenceNumber || null,
        notes: item.notes || null
      }));

      const result = await api.post("/apireceiving/batch", payload);
      setSuccess(`Successfully received ${result.length} items manually!`);
      setBatchItems([]); // clear batch
      // Refresh stock data after successful receiving
      const freshStock = await api.get("/apiinventory").catch(() => []);
      setStockData(freshStock || []);
    } catch (err: any) {
      setError(err.message || "Failed to process manual batch");
    } finally {
      setLoading(false);
    }
  };

  const handlePutaway = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(null);
    setError(null);
    try {
      const result = await api.post("/apireceiving/putaway", {
        ...putawayForm,
        quantity: parseInt(putawayForm.quantity)
      });
      setSuccess(`Putaway completed successfully! Movement ID: ${result.movementId}`);
      setPutawayForm({ itemSku: "", fromLocationCode: "", toLocationCode: "", quantity: "", lotNumber: "", serialNumber: "", notes: "" });
      // Refresh stock data after successful putaway
      const freshStock = await api.get("/apiinventory").catch(() => []);
      setStockData(freshStock || []);
    } catch (err: any) {
      setError(err.message || "Failed to perform putaway");
    } finally {
      setLoading(false);
    }
  };

  // Reset fromLocationCode when SKU changes (prevents stale selection)
  const handlePutawaySkuChange = (val: string) => {
    setPutawayForm({ ...putawayForm, itemSku: val, fromLocationCode: "", quantity: "" });
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-y-auto overflow-x-hidden pt-8 px-8 pb-12 flex flex-col items-center">
        <div className="w-full max-w-5xl flex gap-8">
           
          <div className="flex-1">
            <header className="mb-10 shrink-0">
              <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
                <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
                  <ArrowDownToLine className="h-8 w-8 text-indigo-400" />
                  Receiving & Putaway
                </h1>
                <p className="text-muted-foreground mt-2">Process incoming shipments and move stock within the warehouse in bulk.</p>
              </motion.div>
            </header>

            {success && (
              <div className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex gap-3 items-center text-emerald-400 shrink-0">
                <CheckCircle2 className="h-5 w-5" />
                <p className="text-sm font-medium">{success}</p>
              </div>
            )}
            
            {error && (
              <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex gap-3 items-center text-red-500 shrink-0">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <p className="text-sm">{error}</p>
              </div>
            )}

            {initialLoading ? (
              <div className="p-12 flex justify-center items-center">
                <RefreshCw className="h-8 w-8 animate-spin text-indigo-400" />
              </div>
            ) : (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bento-card relative shadow-2xl p-6"
            >
              <Tabs defaultValue="receive" className="w-full mt-4">
                <TabsList className="grid w-full grid-cols-2 mb-8 bg-zinc-950/50 p-1 rounded-xl">
                  <TabsTrigger 
                    value="receive" 
                    className="data-[state=active]:bg-indigo-500/20 data-[state=active]:text-indigo-400 rounded-lg transition-all"
                  >
                    <ArrowDownToLine className="w-4 h-4 mr-2" />
                    Receive Items
                  </TabsTrigger>
                  <TabsTrigger 
                    value="putaway" 
                    className="data-[state=active]:bg-indigo-500/20 data-[state=active]:text-indigo-400 rounded-lg transition-all"
                  >
                    <ArrowRightLeft className="w-4 h-4 mr-2" />
                    Internal Move (Putaway)
                  </TabsTrigger>
                </TabsList>

                {/* ── Receive Items Tab (Nested Manual/CSV) ── */}
                <TabsContent value="receive" className="mt-0">
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                    <Tabs defaultValue="manual" className="w-full">
                      <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-semibold text-white">Incoming Stock</h2>
                        <TabsList className="bg-black/30 p-1 rounded-lg">
                          <TabsTrigger value="manual" className="data-[state=active]:bg-indigo-500/20 data-[state=active]:text-indigo-400 text-xs rounded-md px-4">
                            <Plus className="w-3.5 h-3.5 mr-1.5" />
                            Manual Entry
                          </TabsTrigger>
                          <TabsTrigger value="csv" className="data-[state=active]:bg-indigo-500/20 data-[state=active]:text-indigo-400 text-xs rounded-md px-4">
                            <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5" />
                            Bulk Upload
                          </TabsTrigger>
                        </TabsList>
                      </div>

                      <TabsContent value="manual" className="mt-0 space-y-8">
                        {/* Add New Item Form */}
                        <div className="space-y-5">
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                              <Label className="text-xs">Item SKU <span className="text-rose-500">*</span></Label>
                              <SearchComboBox
                                items={itemsOptions}
                                value={newItem.itemSku}
                                onChange={(val) => setNewItem({ ...newItem, itemSku: val })}
                                placeholder="Select Item SKU"
                                icon={<Box className="h-4 w-4" />}
                                disabled={loading}
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs">Destination Section <span className="text-rose-500">*</span></Label>
                              <SearchComboBox
                                items={locationsOptions}
                                value={newItem.locationCode}
                                onChange={(val) => setNewItem({ ...newItem, locationCode: val })}
                                placeholder="Select Destination Section"
                                icon={<MapPin className="h-4 w-4" />}
                                disabled={loading}
                              />
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-1.5">
                              <Label className="text-xs">Quantity <span className="text-rose-500">*</span></Label>
                              <Input type="number" min="1" value={newItem.quantity} onChange={e => setNewItem({...newItem, quantity: e.target.value})} className="h-9 bg-black/20 border-white/5" />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs">Lot Number</Label>
                              <Input placeholder="Optional" value={newItem.lotNumber} onChange={e => setNewItem({...newItem, lotNumber: e.target.value})} className="h-9 bg-black/20 border-white/5" />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs">Serial Number</Label>
                              <Input placeholder="Optional" value={newItem.serialNumber} onChange={e => setNewItem({...newItem, serialNumber: e.target.value})} className="h-9 bg-black/20 border-white/5" />
                            </div>
                          </div>

                          <div className="flex justify-end pt-2">
                            <Button type="button" onClick={handleAddBatchItem} variant="secondary" className="gap-2 rounded-xl bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 border-transparent">
                              <Plus className="w-4 h-4" /> Add to Receipt Batch
                            </Button>
                          </div>
                        </div>

                        {/* Pending Batch List */}
                        <div className="space-y-4 pt-6 border-t border-white/10">
                          <h3 className="font-semibold text-white flex items-center justify-between">
                            Pending Receipt Batch ({batchItems.length} items)
                            {batchItems.length > 0 && (
                              <Button onClick={handleProcessManualBatch} disabled={loading} className="h-9 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-lg shadow-indigo-500/20">
                                {loading ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                                Process Batch
                              </Button>
                            )}
                          </h3>
                          
                          {batchItems.length === 0 ? (
                            <div className="p-8 text-center text-sm text-muted-foreground border border-dashed border-white/10 rounded-2xl bg-black/20">
                              No items added to the batch yet. Use the form above to build your receipt batch.
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {batchItems.map((item, index) => (
                                <div key={item.id} className="flex items-center justify-between p-3 rounded-xl bg-black/20 border border-white/5 hover:border-white/10 transition-colors">
                                  <div className="flex flex-col">
                                    <span className="font-medium text-sm text-white">{item.itemSku}</span>
                                    <span className="text-xs text-muted-foreground">Section: <span className="text-indigo-300">{item.locationCode}</span> • Qty: <span className="text-white">{item.quantity}</span></span>
                                  </div>
                                  <Button variant="ghost" size="icon" onClick={() => handleRemoveBatchItem(item.id)} className="h-8 w-8 text-rose-400 hover:bg-rose-500/10 hover:text-rose-400">
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </TabsContent>

                      <TabsContent value="csv" className="mt-0">
                        <div className="space-y-4">
                          <p className="text-sm text-muted-foreground">
                            Upload a CSV file containing multiple items to receive them in bulk.
                          </p>
                          <CsvUploader 
                            templatePath="/templates/receiving_import.csv" 
                            templateFileName="receiving_import.csv"
                            onUpload={handleCsvUpload}
                            loading={loading}
                          />
                        </div>
                      </TabsContent>
                    </Tabs>
                  </div>
                </TabsContent>

                {/* ── Internal Move (Putaway) Tab ── */}
                <TabsContent value="putaway" className="mt-0">
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                    <h2 className="text-xl font-semibold text-white mb-6">Move Internal Stock</h2>
                    <form onSubmit={handlePutaway} className="space-y-6">
                       <div className="space-y-2">
                          <Label>Item SKU <span className="text-rose-500">*</span></Label>
                          <SearchComboBox
                              items={putawayItemOptions}
                              value={putawayForm.itemSku}
                              onChange={handlePutawaySkuChange}
                              placeholder="Select Item to Move"
                              icon={<Box className="h-4 w-4" />}
                              disabled={loading}
                          />
                          {putawayItemOptions.length === 0 && !initialLoading && (
                            <p className="text-xs text-amber-400 flex items-center gap-1 mt-1">
                              <Info className="h-3 w-3" /> No items with available stock found. Receive items first.
                            </p>
                          )}
                        </div>
                      <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <Label>From Section <span className="text-rose-500">*</span></Label>
                          <SearchComboBox
                              items={fromSectionOptions}
                              value={putawayForm.fromLocationCode}
                              onChange={(val) => setPutawayForm({ ...putawayForm, fromLocationCode: val })}
                              placeholder={putawayForm.itemSku ? "Select Source Section" : "Select an item first"}
                              icon={<MapPin className="h-4 w-4" />}
                              disabled={loading || !putawayForm.itemSku}
                          />
                          {putawayForm.itemSku && fromSectionOptions.length === 0 && (
                            <p className="text-xs text-amber-400 flex items-center gap-1 mt-1">
                              <Info className="h-3 w-3" /> No sections contain this item.
                            </p>
                          )}
                        </div>
                        <div className="space-y-2">
                          <Label>To Section <span className="text-rose-500">*</span></Label>
                          <SearchComboBox
                              items={locationsOptions}
                              value={putawayForm.toLocationCode}
                              onChange={(val) => setPutawayForm({ ...putawayForm, toLocationCode: val })}
                              placeholder="Destination Section"
                              icon={<MapPin className="h-4 w-4" />}
                              disabled={loading}
                          />
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-6">
                        <div className="space-y-2">
                          <Label>Quantity <span className="text-rose-500">*</span></Label>
                          <Input type="number" required min="1" value={putawayForm.quantity} onChange={e => setPutawayForm({...putawayForm, quantity: e.target.value})} className="bg-black/20 border-white/10 rounded-xl" />
                        </div>
                        <div className="space-y-2">
                          <Label>Lot Number</Label>
                          <Input placeholder="Optional" value={putawayForm.lotNumber} onChange={e => setPutawayForm({...putawayForm, lotNumber: e.target.value})} className="bg-black/20 border-white/10 rounded-xl" />
                        </div>
                        <div className="space-y-2">
                          <Label>Serial Number</Label>
                          <Input placeholder="Optional" value={putawayForm.serialNumber} onChange={e => setPutawayForm({...putawayForm, serialNumber: e.target.value})} className="bg-black/20 border-white/10 rounded-xl" />
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <Label>Notes</Label>
                        <Input placeholder="Optional notes..." value={putawayForm.notes} onChange={e => setPutawayForm({...putawayForm, notes: e.target.value})} className="bg-black/20 border-white/10 rounded-xl" />
                      </div>

                      <Button type="submit" disabled={loading} className="w-full h-12 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/20">
                        {loading ? <RefreshCw className="h-5 w-5 animate-spin mr-2" /> : <Save className="h-5 w-5 mr-2" />}
                        Process Putaway Move
                      </Button>
                    </form>
                  </div>
                </TabsContent>
              </Tabs>
            </motion.div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
