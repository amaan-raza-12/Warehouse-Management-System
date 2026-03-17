"use client";

import { motion } from "framer-motion";
import { 
  Package, 
  Search,
  Plus,
  Loader2,
  AlertCircle,
  RefreshCw,
  Printer,
  Upload,
  Check,
  CheckCircle2,
  XCircle,
  Download,
  Settings2,
  Percent,
  FileSpreadsheet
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
import { useEffect, useState, useRef, useCallback } from "react";
import { useApi } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { Label as UILabel } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import Papa from "papaparse";
import { ItemForm } from "./components/ItemForm";
import { ApiItemDto } from "./types";
import { useAuth } from "@/components/providers/AuthProvider";

interface ApiItemDiscountDto {
  itemId: number;
  itemSku: string;
  itemName: string;
  isCustom: boolean;
  effectiveFree: number;
  effectiveSilver: number;
  effectiveGold: number;
  effectiveDiamond: number;
}

interface CsvItemRow {
  sku: string;
  productName: string;
  description?: string;
  unitOfMeasure?: string;
  requiresLot?: boolean;
  requiresSerial?: boolean;
}

interface BulkImportResult {
  totalProcessed: number;
  totalCreated: number;
  erroredSkus: string[];
  errors: string[];
}

export default function ItemsPage() {
  const { currentUser, isLoading: isAuthLoading } = useAuth();
  const role = currentUser?.roleLabel || "Customer";
  
  const [items, setItems] = useState<ApiItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<string | number>("manual");

  // Settings for dropdowns
  const [categories, setCategories] = useState<string[]>([]);
  const [makes, setMakes] = useState<string[]>([]);
  const [models, setModels] = useState<string[]>([]);

  // Discount specific states
  const [itemDiscounts, setItemDiscounts] = useState<Record<number, ApiItemDiscountDto>>({});
  const [editingDiscountItem, setEditingDiscountItem] = useState<ApiItemDto | null>(null);
  const [discountForm, setDiscountForm] = useState({ free: 0, silver: 0, gold: 0, diamond: 0 });
  const [savingDiscount, setSavingDiscount] = useState(false);
  
  // Edit Form State
  const [editingItem, setEditingItem] = useState<ApiItemDto | null>(null);

  // Bulk CSV state
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [parsedItems, setParsedItems] = useState<CsvItemRow[]>([]);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [bulkResult, setBulkResult] = useState<BulkImportResult | null>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);
  
  const api = useApi();

  const fetchDropdownSettings = useCallback(async () => {
    try {
      const [cats, mks, mds] = await Promise.all([
        api.get("/apisettings/lists/ProductCategories"),
        api.get("/apisettings/lists/VehicleMakes"),
        api.get("/apisettings/lists/VehicleModels")
      ]);
      setCategories(cats || []);
      setMakes(mks || []);
      setModels(mds || []);
    } catch(err) {
      console.error("Failed to load settings array", err);
    }
  }, [api]);

  const fetchDiscounts = useCallback(async () => {
    try {
      const data: ApiItemDiscountDto[] = await api.get("/apidiscounts/items");
      const map: Record<number, ApiItemDiscountDto> = {};
      data.forEach(d => map[d.itemId] = d);
      setItemDiscounts(map);
    } catch(err) {
      console.error(err);
    }
  }, [api]);

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.get("/apiitems");
      setItems(data);
    } catch(err: any) {
      setError(err.message || "Failed to load items");
    } finally {
      setLoading(false);
    }
  }, [api]);

  const handlePrintLabel = (item: ApiItemDto) => {
    const url = `${process.env.NEXT_PUBLIC_WMS_API_URL || 'http://localhost:5242'}/api/apireports/item-label?sku=${encodeURIComponent(item.sku)}&itemName=${encodeURIComponent(item.productName)}&uom=${encodeURIComponent(item.unitOfMeasure)}`;
    window.open(url, '_blank');
  };

  const handleEditDiscount = (item: ApiItemDto) => {
    const disc = itemDiscounts[item.id];
    setDiscountForm({
      free: disc?.effectiveFree ?? 0,
      silver: disc?.effectiveSilver ?? 0,
      gold: disc?.effectiveGold ?? 0,
      diamond: disc?.effectiveDiamond ?? 0,
    });
    setEditingDiscountItem(item);
  };

  const saveDiscountOverride = async () => {
    if (!editingDiscountItem) return;
    setSavingDiscount(true);
    try {
      await api.put(`/apidiscounts/items/${editingDiscountItem.id}`, discountForm);
      setEditingDiscountItem(null);
      fetchDiscounts();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save discount override.");
    } finally {
      setSavingDiscount(false);
    }
  };

  const resetDiscountToDefault = async () => {
    if (!editingDiscountItem) return;
    setSavingDiscount(true);
    try {
      await api.delete(`/apidiscounts/items/${editingDiscountItem.id}`);
      setEditingDiscountItem(null);
      fetchDiscounts();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to reset discount.");
    } finally {
      setSavingDiscount(false);
    }
  };

  const handleSaveItem = async (data: Partial<ApiItemDto>) => {
    try {
      if (editingItem?.id) {
        await api.put(`/apiitems/${editingItem.id}`, data);
      } else {
        await api.post("/apiitems", data);
      }
      setIsDialogOpen(false);
      setEditingItem(null);
      fetchItems();
    } catch(err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save item");
    }
  };

  const handleDeleteItem = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this item?")) return;
    try {
      await api.delete(`/apiitems/${id}`);
      fetchItems();
    } catch(err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete item");
    }
  };

  const handleCsvFileChange = (file: File | null) => {
    setCsvFile(file);
    setParsedItems([]);
    setCsvErrors([]);
    setBulkResult(null);
    
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const errors: string[] = [];
        const items: CsvItemRow[] = [];

        results.data.forEach((row: any, index: number) => {
          const sku = (row.sku || row.SKU || row.Sku || "").trim();
          const name = (row.productName || row.ProductName || row.name || row.Name || "").trim();

          if (!sku) {
            errors.push(`Row ${index + 1}: Missing SKU.`);
            return;
          }
          if (!name) {
            errors.push(`Row ${index + 1}: Missing Product Name for SKU "${sku}".`);
            return;
          }

          items.push({
            sku,
            productName: name,
            description: (row.description || row.Description || "").trim(),
            unitOfMeasure: (row.unitOfMeasure || row.UnitOfMeasure || row.uom || row.UOM || "EA").trim(),
            requiresLot: ["true", "1", "yes"].includes((row.requiresLot || row.RequiresLot || "").toString().toLowerCase()),
            requiresSerial: ["true", "1", "yes"].includes((row.requiresSerial || row.RequiresSerial || "").toString().toLowerCase()),
          });
        });

        setParsedItems(items);
        setCsvErrors(errors);
      },
      error: (err) => {
        setCsvErrors([`Failed to parse CSV: ${err.message}`]);
      },
    });
  };

  const handleBulkImport = async () => {
    if (parsedItems.length === 0) return;
    setBulkSaving(true);
    setBulkResult(null);
    try {
      const payload = {
        items: parsedItems.map((item) => ({
          sku: item.sku,
          productName: item.productName,
          description: item.description || "",
          unitOfMeasure: item.unitOfMeasure || "EA",
          requiresLot: item.requiresLot ?? false,
          requiresSerial: item.requiresSerial ?? false,
        })),
      };
      const res = await api.post("/apiitems/bulk", payload);
      setBulkResult(res.data);
      fetchItems();
    } catch (err: unknown) {
      setCsvErrors([err instanceof Error ? err.message : "Bulk import failed."]);
    } finally {
      setBulkSaving(false);
    }
  };

  const downloadCsvTemplate = () => {
    const header = "sku,productName,description,unitOfMeasure,requiresLot,requiresSerial";
    const sample = "ITEM-001,Box of Bolts,Standard M8 bolts,EA,false,false\nITEM-002,Pallet Wrap,500m stretch film roll,EA,true,false";
    const blob = new Blob([header + "\n" + sample], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bulk_items_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetBulkState = () => {
    setCsvFile(null);
    setParsedItems([]);
    setCsvErrors([]);
    setBulkResult(null);
    if (csvInputRef.current) csvInputRef.current.value = "";
  };

  useEffect(() => {
    if (!isAuthLoading) {
      fetchItems();
      fetchDiscounts();
      fetchDropdownSettings();
    }
  }, [fetchItems, fetchDiscounts, fetchDropdownSettings, isAuthLoading]);

  const filteredItems = items.filter(item => {
    const searchMatch = item.sku.toLowerCase().includes(searchQuery.toLowerCase()) || 
      item.productName.toLowerCase().includes(searchQuery.toLowerCase());
    return searchMatch;
  });

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar />
      
      <main className="flex-1 overflow-y-auto overflow-x-hidden pt-8 px-8 pb-12 flex flex-col">
        <header className="mb-10 flex items-center justify-between shrink-0">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <h1 className="text-3xl font-bold tracking-tight">Item Master</h1>
            <p className="text-muted-foreground">Manage your SKUs, fitments, and detailed descriptions.</p>
          </motion.div>
          
          <div className="flex items-center gap-4">
            <Button 
              variant="outline" 
              size="icon" 
              onClick={fetchItems} 
              disabled={loading}
              className="h-10 w-10 rounded-xl bg-white/5 border-white/10"
              title="Refresh Data"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-muted-foreground' : ''}`} />
            </Button>
            <div className="relative w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input 
                placeholder="Search SKU or Name..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 rounded-xl bg-white/5 pl-10 ring-1 ring-white/10"
              />
            </div>

            {/* CREATE / UPLOAD DIALOG */}
            {role !== "Customer" && (
              <Dialog open={isDialogOpen} onOpenChange={(open) => { 
                setIsDialogOpen(open); 
                if (!open) { 
                  resetBulkState(); 
                  setActiveTab("manual"); 
                  setEditingItem(null);
                } 
              }}>
                <DialogTrigger render={
                  <Button className="h-10 gap-2 rounded-xl bg-primary px-6 font-semibold shadow-lg shadow-primary/20 hover:bg-primary/90" onClick={() => { setActiveTab("manual"); setEditingItem(null); setIsDialogOpen(true); }}>
                    <Plus className="h-4 w-4" />
                    New Item
                  </Button>
                } />
                <DialogContent className="bg-zinc-900 border-white/10 text-white sm:max-w-[800px] h-[85vh] flex flex-col overflow-hidden">
                  <DialogHeader className="shrink-0 mb-4">
                    <DialogTitle>{editingItem ? 'Edit Item' : 'Add Items'}</DialogTitle>
                    <DialogDescription className="text-muted-foreground">
                      {editingItem ? 'Update the details for this SKU.' : 'Add a single item or bulk import via CSV.'}
                    </DialogDescription>
                  </DialogHeader>
                  
                  {!editingItem ? (
                    <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col h-full min-h-0">
                      <TabsList className="w-full bg-zinc-800/50 shrink-0">
                        <TabsTrigger value="manual" className="flex-1 gap-1.5"><Plus className="h-3.5 w-3.5" />Manual Entry</TabsTrigger>
                        <TabsTrigger value="bulk" className="flex-1 gap-1.5"><FileSpreadsheet className="h-3.5 w-3.5" />Bulk Upload</TabsTrigger>
                      </TabsList>
                      <TabsContent value="manual" className="flex-1 overflow-y-auto min-h-0 mt-2">
                        <ItemForm 
                          initialData={null} 
                          onSave={handleSaveItem} 
                          onCancel={() => setIsDialogOpen(false)} 
                          categories={categories}
                          makes={makes}
                          models={models}
                        />
                      </TabsContent>
                      <TabsContent value="bulk" className="flex-1 overflow-y-auto min-h-0 mt-2">
                        <div className="space-y-4 py-4 pr-2">
                          {/* Template download */}
                          <div className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10">
                            <div>
                              <p className="text-sm font-medium">CSV Template</p>
                              <p className="text-xs text-muted-foreground">Columns: sku, productName, description, unitOfMeasure, requiresLot, requiresSerial</p>
                            </div>
                            <Button variant="outline" size="sm" onClick={downloadCsvTemplate} className="gap-1.5 text-xs border-white/10 hover:bg-white/10">
                              <Download className="h-3.5 w-3.5" />
                              Download
                            </Button>
                          </div>

                          {/* File picker */}
                          <div 
                            className={`border-2 border-dashed ${csvFile ? 'border-primary/50 bg-primary/5' : 'border-white/10'} rounded-xl p-6 flex flex-col items-center justify-center gap-2 transition-colors cursor-pointer hover:border-primary/30`}
                            onClick={() => csvInputRef.current?.click()}
                          >
                            {csvFile ? (
                              <>
                                <FileSpreadsheet className="h-10 w-10 text-primary" />
                                <p className="text-sm font-mono">{csvFile.name}</p>
                                <p className="text-xs text-muted-foreground">{parsedItems.length} items parsed</p>
                                <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); resetBulkState(); }} className="h-6 text-red-400 text-xs">Remove File</Button>
                              </>
                            ) : (
                              <>
                                <Upload className="h-10 w-10 text-muted-foreground" />
                                <p className="text-sm text-muted-foreground">Click to select a <span className="text-primary font-medium">.csv</span> file</p>
                              </>
                            )}
                            <input ref={csvInputRef} type="file" accept=".csv" className="hidden" onChange={e => handleCsvFileChange(e.target.files?.[0] || null)} />
                          </div>

                          {/* Parse Errors & Previews Here */}
                          {csvErrors.length > 0 && (
                            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 max-h-32 overflow-y-auto custom-scrollbar">
                              <div className="flex items-center gap-2 mb-1">
                                <XCircle className="h-4 w-4 text-red-400 shrink-0" />
                                <p className="text-xs font-semibold text-red-400">{csvErrors.length} issue(s)</p>
                              </div>
                              {csvErrors.map((err, i) => (
                                <p key={i} className="text-xs text-red-300 ml-6">{err}</p>
                              ))}
                            </div>
                          )}

                          {parsedItems.length > 0 && !bulkResult && (
                            <Button onClick={handleBulkImport} disabled={bulkSaving} className="w-full h-11 gap-2">
                              {bulkSaving ? (
                                <><Loader2 className="h-4 w-4 animate-spin" />Importing {parsedItems.length} items...</>
                              ) : (
                                <><Upload className="h-4 w-4" />Import {parsedItems.length} Items</>
                              )}
                            </Button>
                          )}

                          {bulkResult && (
                            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 space-y-2">
                              <div className="flex items-center gap-2">
                                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                                <p className="text-sm font-semibold text-emerald-400">Import Complete</p>
                              </div>
                              <div className="grid grid-cols-2 gap-2 text-xs">
                                <p className="text-muted-foreground">Processed: <span className="text-white">{bulkResult.totalProcessed}</span></p>
                                <p className="text-muted-foreground">Created: <span className="text-emerald-400">{bulkResult.totalCreated}</span></p>
                              </div>
                              <Button onClick={() => { resetBulkState(); setIsDialogOpen(false); }} className="w-full h-11 gap-2 mt-2">
                                <Check className="h-4 w-4" />
                                Done
                              </Button>
                            </div>
                          )}
                        </div>
                      </TabsContent>
                    </Tabs>
                  ) : (
                    // EDIT MODE
                    <div className="flex-1 overflow-y-auto min-h-0 custom-scrollbar">
                      <ItemForm 
                        initialData={editingItem} 
                        onSave={handleSaveItem} 
                        onCancel={() => setIsDialogOpen(false)} 
                        categories={categories}
                        makes={makes}
                        models={models}
                      />
                    </div>
                  )}
                </DialogContent>
              </Dialog>
            )}
          </div>
        </header>

        {error && (
          <div className="mb-8 p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex gap-3 items-center text-red-500 shrink-0">
            <AlertCircle className="h-5 w-5" />
            <p className="text-sm">{error}</p>
            <Button variant="outline" size="sm" onClick={fetchItems} className="ml-auto text-red-500 border-red-500/50 hover:bg-red-500/10">Retry</Button>
          </div>
        )}

        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="bento-card flex-1 flex flex-col min-h-0 relative"
        >
          {loading ? (
            <div className="flex items-center justify-center h-full flex-col gap-4 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin" />
              <p>Loading catalog...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-6 text-muted-foreground">
              <Package className="h-12 w-12 mb-4 opacity-20" />
              <h3 className="text-lg font-medium text-white mb-1">No items found</h3>
              <p className="text-sm max-w-sm">
                Get started by creating a new item in your catalog.
              </p>
            </div>
          ) : (
            <div className="overflow-auto custom-scrollbar flex-1 rounded-md border border-white/5">
              <Table>
                <TableHeader className="bg-zinc-900/50 sticky top-0 z-10 backdrop-blur-sm">
                  <TableRow className="hover:bg-transparent border-white/10">
                    <TableHead className="w-[120px]">SKU</TableHead>
                    <TableHead className="min-w-[200px]">Product / Category</TableHead>
                    {role !== "Customer" && <TableHead>Stock / Loc</TableHead>}
                    <TableHead>Price</TableHead>
                    <TableHead>Options</TableHead>
                    {role !== "Customer" && <TableHead className="text-right">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredItems.map((item) => (
                    <TableRow key={item.id} className="border-white/5 hover:bg-white/5 cursor-pointer" onClick={() => { if(role !== "Customer") { setEditingItem(item); setIsDialogOpen(true); } }}>
                      <TableCell className="font-mono font-medium text-white">
                        {item.sku}
                        {item.productStatus && <div className="mt-1 text-[10px] text-muted-foreground">{item.productStatus}</div>}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-white">{item.productName}</div>
                        <div className="text-xs text-muted-foreground flex gap-2 items-center mt-1">
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/5 border border-white/10">{item.category || "Uncategorized"}</span>
                          {item.brand && <span>{item.brand}</span>}
                        </div>
                      </TableCell>
                      {role !== "Customer" && (
                        <TableCell>
                          <div className="text-sm font-medium">{item.quantityOnHand} <span className="text-xs text-muted-foreground">{item.unitOfMeasure}</span></div>
                          <div className="text-[10px] text-muted-foreground mt-1">Bin: {item.binLocation || "Unassigned"}</div>
                        </TableCell>
                      )}
                      <TableCell>
                        <div className="text-emerald-400 font-medium">${item.salePrice?.toFixed(2)}</div>
                        <div className="text-[10px] text-muted-foreground line-through mt-0.5">${item.msrp?.toFixed(2)}</div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1.5 pt-1">
                          {item.requiresLot && <Badge variant="secondary" className="bg-blue-500/10 text-blue-400 border-transparent h-5 text-[10px]">Lot</Badge>}
                          {item.requiresSerial && <Badge variant="secondary" className="bg-purple-500/10 text-purple-400 border-transparent h-5 text-[10px]">Serial</Badge>}
                          <Badge variant="outline" className={`${item.isActive ? 'border-emerald-500/20 text-emerald-500 bg-emerald-500/10' : 'border-white/10 text-muted-foreground'} h-5 text-[10px]`}>
                            {item.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                      </TableCell>
                      {role !== "Customer" && (
                        <TableCell className="text-right">
                           <div className="flex justify-end gap-1" onClick={e => e.stopPropagation()}>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handlePrintLabel(item)}
                              className="h-8 w-8 p-0 hover:bg-white/10 text-muted-foreground hover:text-primary"
                              title="Print Label"
                            >
                              <Printer className="h-4 w-4" />
                            </Button>
                            {role === "Owner" && (
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={(e) => { e.stopPropagation(); handleDeleteItem(item.id); }}
                                className="h-8 w-8 p-0 hover:bg-red-500/10 text-red-500/70 hover:text-red-500"
                                title="Delete Item"
                              >
                                ✕
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      )}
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
