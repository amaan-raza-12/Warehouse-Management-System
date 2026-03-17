"use client";

import { useState, useEffect } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ApiItemDto, VehicleFitmentDto, BulkPricingTierDto } from "../types";
import { useAuth } from "@/components/providers/AuthProvider";
import { Loader2, Plus, Trash2 } from "lucide-react";

interface ItemFormProps {
  initialData?: ApiItemDto | null;
  onSave: (data: Partial<ApiItemDto>) => Promise<void>;
  onCancel: () => void;
  categories: string[];
  makes: string[];
  models: string[];
}

export function ItemForm({ initialData, onSave, onCancel, categories, makes, models }: ItemFormProps) {
  const { currentUser } = useAuth();
  const role = currentUser?.roleLabel || "Customer";
  
  const canSeeCost = role === "Owner" || role === "Staff";
  const canSeeInternal = role === "Owner" || role === "Staff";

  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<Partial<ApiItemDto>>({
    sku: "",
    oemPartNumbers: [],
    productName: "",
    crossReferenceTokens: "",
    category: "",
    model: "",
    description: "",
    brand: "",
    condition: "New",
    warranty: "",
    unitOfMeasure: "EA",
    imageUrls: [],
    vehicleFitments: [],
    msrp: 0,
    salePrice: 0,
    cost: 0,
    discountTiers: [],
    quantityOnHand: 0,
    binLocation: "",
    reorderPoint: 0,
    reorderQuantity: 0,
    requiresLot: false,
    requiresSerial: false,
    barcodes: [],
    taxCode: "",
    assetAccountId: "",
    cogsAccountId: "",
    supplierId: null,
    supplierPartNumber: "",
    leadTimeDays: 0,
    minimumOrderQuantity: 0,
    weightGrams: 0,
    widthCm: 0,
    lengthCm: 0,
    heightCm: 0,
    countryOfOrigin: "",
    hsTariffCode: "",
    hazmatClass: "",
    notes: "",
    isActive: true,
  });

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
    }
  }, [initialData]);

  const handleChange = (field: keyof ApiItemDto, value: string | number | boolean | string[] | any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(formData);
    } finally {
      setSaving(false);
    }
  };

  const addFitment = () => {
    setFormData(prev => ({
      ...prev,
      vehicleFitments: [...(prev.vehicleFitments || []), { brand: "", model: "", variant: "", yearStart: new Date().getFullYear(), yearEnd: new Date().getFullYear() }]
    }));
  };

  const updateFitment = (index: number, field: string, value: string | number) => {
    const list = [...(formData.vehicleFitments || [])];
    list[index] = { ...list[index], [field]: value };
    handleChange("vehicleFitments", list);
  };

  const removeFitment = (index: number) => {
    const list = [...(formData.vehicleFitments || [])];
    list.splice(index, 1);
    handleChange("vehicleFitments", list);
  };

  const addTier = () => {
    setFormData(prev => ({
      ...prev,
      discountTiers: [...(prev.discountTiers || []), { minQuantity: 0, discountPercentage: 0 }]
    }));
  };

  const updateTier = (index: number, field: string, value: number) => {
    const list = [...(formData.discountTiers || [])];
    list[index] = { ...list[index], [field]: value };
    handleChange("discountTiers", list);
  };

  const removeTier = (index: number) => {
    const list = [...(formData.discountTiers || [])];
    list.splice(index, 1);
    handleChange("discountTiers", list);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto px-1 py-4 custom-scrollbar">
        <Tabs defaultValue="sec1" className="w-full">
          <TabsList className="w-full flex flex-wrap h-auto bg-zinc-800/50 p-1 rounded-xl mb-4">
            <TabsTrigger value="sec1" className="flex-auto">Identification</TabsTrigger>
            <TabsTrigger value="sec2" className="flex-auto">Details</TabsTrigger>
            <TabsTrigger value="sec3" className="flex-auto">Fitment</TabsTrigger>
            <TabsTrigger value="sec4" className="flex-auto">Pricing</TabsTrigger>
            {canSeeInternal && <TabsTrigger value="sec5" className="flex-auto">Stock</TabsTrigger>}
            {role === "Owner" && <TabsTrigger value="sec6" className="flex-auto">Financial</TabsTrigger>}
            {canSeeInternal && <TabsTrigger value="sec7" className="flex-auto">Supplier</TabsTrigger>}
            {canSeeInternal && <TabsTrigger value="sec8" className="flex-auto">Shipping</TabsTrigger>}
            {canSeeInternal && <TabsTrigger value="sec9" className="flex-auto">Notes</TabsTrigger>}
          </TabsList>

          {/* Section 1 */}
          <TabsContent value="sec1" className="space-y-4 outline-none">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>SKU / Part No. *</Label>
                <Input required value={formData.sku} onChange={e => handleChange("sku", e.target.value)} className="bg-white/5 border-white/10" />
              </div>
              <div className="space-y-2">
                <Label>Product Name *</Label>
                <Input required value={formData.productName} onChange={e => handleChange("productName", e.target.value)} className="bg-white/5 border-white/10" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={formData.category} onValueChange={v => handleChange("category", v)}>
                  <SelectTrigger className="bg-white/5 border-white/10"><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent className="bg-zinc-800 border-white/10 text-white">
                    {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Model (General)</Label>
                <Select value={formData.model} onValueChange={v => handleChange("model", v)}>
                  <SelectTrigger className="bg-white/5 border-white/10"><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent className="bg-zinc-800 border-white/10 text-white">
                    {models.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>OEM Part Numbers (comma separated)</Label>
              <Input value={(formData.oemPartNumbers || []).join(', ')} onChange={e => handleChange("oemPartNumbers", e.target.value.split(',').map(s=>s.trim()).filter(Boolean))} className="bg-white/5 border-white/10" placeholder="OEM-1, OEM-2" />
            </div>
            <div className="space-y-2">
              <Label>Cross Reference Tokens (comma separated)</Label>
              <Input value={formData.crossReferenceTokens} onChange={e => handleChange("crossReferenceTokens", e.target.value)} className="bg-white/5 border-white/10" placeholder="keywords" />
            </div>
          </TabsContent>

          {/* Section 2 */}
          <TabsContent value="sec2" className="space-y-4 outline-none">
            <div className="space-y-2">
              <Label>Description</Label>
              <Input value={formData.description} onChange={e => handleChange("description", e.target.value)} className="bg-white/5 border-white/10" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Brand / Manufacturer</Label>
                <Select value={formData.brand} onValueChange={v => handleChange("brand", v)}>
                  <SelectTrigger className="bg-white/5 border-white/10"><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent className="bg-zinc-800 border-white/10 text-white">
                    {makes.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Unit of Measure</Label>
                <Select value={formData.unitOfMeasure} onValueChange={v => handleChange("unitOfMeasure", v)}>
                  <SelectTrigger className="bg-white/5 border-white/10"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-zinc-800 border-white/10 text-white">
                    <SelectItem value="EA">Each (EA)</SelectItem>
                    <SelectItem value="BX">Box (BX)</SelectItem>
                    <SelectItem value="PL">Pallet (PL)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Condition</Label>
                <Select value={formData.condition} onValueChange={v => handleChange("condition", v)}>
                  <SelectTrigger className="bg-white/5 border-white/10"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-zinc-800 border-white/10 text-white">
                    <SelectItem value="New">New</SelectItem>
                    <SelectItem value="Used">Used</SelectItem>
                    <SelectItem value="Refurbished">Refurbished</SelectItem>
                    <SelectItem value="Core">Core</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Warranty Period</Label>
                <Input value={formData.warranty} onChange={e => handleChange("warranty", e.target.value)} placeholder="e.g. 1 Year" className="bg-white/5 border-white/10" />
              </div>
            </div>
          </TabsContent>

          {/* Section 3 - Fitment */}
          <TabsContent value="sec3" className="space-y-4 outline-none">
            <div className="flex items-center justify-between mb-2">
              <Label>Vehicle Fitments</Label>
              <Button type="button" variant="outline" size="sm" onClick={addFitment} className="h-8 gap-1"><Plus className="h-4 w-4"/> Add</Button>
            </div>
            {formData.vehicleFitments?.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No fitments added.</p>}
            <div className="space-y-3">
              {formData.vehicleFitments?.map((f, i) => (
                <div key={i} className="flex items-end gap-2 p-3 bg-white/5 border border-white/10 rounded-xl">
                  <div className="grid grid-cols-4 gap-2 flex-1 relative">
                    <Input placeholder="Brand" value={f.brand} onChange={e => updateFitment(i, 'brand', e.target.value)} className="bg-transparent h-8 text-sm" />
                    <Input placeholder="Model" value={f.model} onChange={e => updateFitment(i, 'model', e.target.value)} className="bg-transparent h-8 text-sm" />
                    <Input type="number" placeholder="Start" value={f.yearStart} onChange={e => updateFitment(i, 'yearStart', parseInt(e.target.value))} className="bg-transparent h-8 text-sm" />
                    <Input type="number" placeholder="End" value={f.yearEnd} onChange={e => updateFitment(i, 'yearEnd', parseInt(e.target.value))} className="bg-transparent h-8 text-sm" />
                    <Input placeholder="Variant" value={f.variant} onChange={e => updateFitment(i, 'variant', e.target.value)} className="bg-transparent h-8 text-sm col-span-4 mt-2" />
                  </div>
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeFitment(i)} className="h-8 w-8 text-red-400 hover:text-red-300 hover:bg-red-400/10 shrink-0"><Trash2 className="h-4 w-4"/></Button>
                </div>
              ))}
            </div>
          </TabsContent>

          {/* Section 4 - Pricing */}
          <TabsContent value="sec4" className="space-y-4 outline-none">
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>MSRP</Label>
                <Input type="number" step="0.01" value={formData.msrp} onChange={e => handleChange("msrp", parseFloat(e.target.value)||0)} className="bg-white/5 border-white/10" />
              </div>
              <div className="space-y-2">
                <Label>Sale Price *</Label>
                <Input type="number" required step="0.01" value={formData.salePrice} onChange={e => handleChange("salePrice", parseFloat(e.target.value)||0)} className="bg-white/5 border-white/10" />
              </div>
              {canSeeCost && (
                <div className="space-y-2">
                  <Label>Cost</Label>
                  <Input type="number" step="0.01" value={formData.cost} onChange={e => handleChange("cost", parseFloat(e.target.value)||0)} className="bg-white/5 border-white/10" />
                </div>
              )}
            </div>
            {role === "Owner" && (
              <div className="pt-4">
                <div className="flex items-center justify-between mb-2">
                  <Label>Bulk Pricing Tiers</Label>
                  <Button type="button" variant="outline" size="sm" onClick={addTier} className="h-8 gap-1"><Plus className="h-4 w-4"/> Add</Button>
                </div>
                <div className="space-y-2">
                  {formData.discountTiers?.map((t, i) => (
                    <div key={i} className="flex gap-2">
                      <Input type="number" placeholder="Min Qty" value={t.minQuantity} onChange={e => updateTier(i, 'minQuantity', parseInt(e.target.value)||0)} className="bg-white/5" />
                      <Input type="number" placeholder="Discount %" value={t.discountPercentage} onChange={e => updateTier(i, 'discountPercentage', parseFloat(e.target.value)||0)} className="bg-white/5" />
                      <Button type="button" variant="ghost" size="icon" onClick={() => removeTier(i)} className="shrink-0 text-red-400"><Trash2 className="h-4 w-4"/></Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          {/* Section 5 - Stock */}
          {canSeeInternal && (
            <TabsContent value="sec5" className="space-y-4 outline-none">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Bin Location</Label>
                  <Input value={formData.binLocation} onChange={e => handleChange("binLocation", e.target.value)} className="bg-white/5" />
                </div>
                <div className="space-y-2">
                  <Label>Barcodes (comma separated)</Label>
                  <Input value={(formData.barcodes||[]).join(',')} onChange={e => handleChange("barcodes", e.target.value.split(',').map(s=>s.trim()).filter(Boolean))} className="bg-white/5" />
                </div>
                <div className="space-y-2">
                  <Label>Reorder Point</Label>
                  <Input type="number" value={formData.reorderPoint} onChange={e => handleChange("reorderPoint", parseInt(e.target.value)||0)} className="bg-white/5" />
                </div>
                <div className="space-y-2">
                  <Label>Reorder Quantity</Label>
                  <Input type="number" value={formData.reorderQuantity} onChange={e => handleChange("reorderQuantity", parseInt(e.target.value)||0)} className="bg-white/5" />
                </div>
              </div>
              <div className="flex gap-6 mt-4">
                <div className="flex items-center space-x-2">
                  <Checkbox id="reqLot" checked={formData.requiresLot} onCheckedChange={(checked) => handleChange("requiresLot", !!checked)} />
                  <label htmlFor="reqLot" className="text-sm">Requires Lot</label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox id="reqSerial" checked={formData.requiresSerial} onCheckedChange={(checked) => handleChange("requiresSerial", !!checked)} />
                  <label htmlFor="reqSerial" className="text-sm">Requires Serial</label>
                </div>
              </div>
            </TabsContent>
          )}

          {/* Section 6 - Financial */}
          {role === "Owner" && (
            <TabsContent value="sec6" className="space-y-4 outline-none">
              <div className="grid grid-cols-1 gap-4">
                <div className="space-y-2">
                  <Label>Tax Code</Label>
                  <Input value={formData.taxCode} onChange={e => handleChange("taxCode", e.target.value)} className="bg-white/5" />
                </div>
                <div className="space-y-2">
                  <Label>Asset Account ID</Label>
                  <Input value={formData.assetAccountId} onChange={e => handleChange("assetAccountId", e.target.value)} className="bg-white/5" />
                </div>
                <div className="space-y-2">
                  <Label>COGS Account ID</Label>
                  <Input value={formData.cogsAccountId} onChange={e => handleChange("cogsAccountId", e.target.value)} className="bg-white/5" />
                </div>
              </div>
            </TabsContent>
          )}

          {/* Section 7 - Supplier */}
          {canSeeInternal && (
            <TabsContent value="sec7" className="space-y-4 outline-none">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Supplier ID</Label>
                  <Input type="number" value={formData.supplierId || ''} onChange={e => handleChange("supplierId", parseInt(e.target.value) || null)} className="bg-white/5" />
                </div>
                <div className="space-y-2">
                  <Label>Supplier Part No.</Label>
                  <Input value={formData.supplierPartNumber} onChange={e => handleChange("supplierPartNumber", e.target.value)} className="bg-white/5" />
                </div>
                <div className="space-y-2">
                  <Label>Lead Time (Days)</Label>
                  <Input type="number" value={formData.leadTimeDays} onChange={e => handleChange("leadTimeDays", parseInt(e.target.value)||0)} className="bg-white/5" />
                </div>
                <div className="space-y-2">
                  <Label>Min Order Qty</Label>
                  <Input type="number" value={formData.minimumOrderQuantity} onChange={e => handleChange("minimumOrderQuantity", parseInt(e.target.value)||0)} className="bg-white/5" />
                </div>
              </div>
            </TabsContent>
          )}

          {/* Section 8 - Shipping */}
          {canSeeInternal && (
            <TabsContent value="sec8" className="space-y-4 outline-none">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-2 text-xs md:text-sm">
                  <Label className="truncate">Weight (g)</Label>
                  <Input type="number" value={formData.weightGrams} onChange={e => handleChange("weightGrams", parseFloat(e.target.value)||0)} className="bg-white/5" />
                </div>
                <div className="space-y-2 text-xs md:text-sm">
                  <Label className="truncate">Length (cm)</Label>
                  <Input type="number" value={formData.lengthCm} onChange={e => handleChange("lengthCm", parseFloat(e.target.value)||0)} className="bg-white/5" />
                </div>
                <div className="space-y-2 text-xs md:text-sm">
                  <Label className="truncate">Width (cm)</Label>
                  <Input type="number" value={formData.widthCm} onChange={e => handleChange("widthCm", parseFloat(e.target.value)||0)} className="bg-white/5" />
                </div>
                <div className="space-y-2 text-xs md:text-sm">
                  <Label className="truncate">Height (cm)</Label>
                  <Input type="number" value={formData.heightCm} onChange={e => handleChange("heightCm", parseFloat(e.target.value)||0)} className="bg-white/5" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="space-y-2">
                  <Label>Country of Origin</Label>
                  <Input value={formData.countryOfOrigin} onChange={e => handleChange("countryOfOrigin", e.target.value)} className="bg-white/5" />
                </div>
                <div className="space-y-2">
                  <Label>HS Tariff Code</Label>
                  <Input value={formData.hsTariffCode} onChange={e => handleChange("hsTariffCode", e.target.value)} className="bg-white/5" />
                </div>
                <div className="space-y-2">
                  <Label>Hazmat Class</Label>
                  <Input value={formData.hazmatClass} onChange={e => handleChange("hazmatClass", e.target.value)} className="bg-white/5" />
                </div>
              </div>
            </TabsContent>
          )}

          {/* Section 9 - Notes */}
          {canSeeInternal && (
            <TabsContent value="sec9" className="space-y-4 outline-none">
              <div className="space-y-2">
                <Label>Internal Notes</Label>
                <textarea 
                  value={formData.notes} 
                  onChange={e => handleChange("notes", e.target.value)} 
                  className="w-full h-32 bg-white/5 border border-white/10 rounded-md p-3 text-sm focus:outline-none focus:ring-1 focus:ring-white/20 custom-scrollbar" 
                />
              </div>
              <div className="flex items-center space-x-2 mt-4">
                <Checkbox id="isActive" checked={formData.isActive} onCheckedChange={(checked) => handleChange("isActive", !!checked)} />
                <label htmlFor="isActive" className="text-sm">Active (Available for sales/operations)</label>
              </div>
            </TabsContent>
          )}

        </Tabs>
      </div>
      <div className="pt-4 border-t border-white/10 shrink-0 flex gap-4">
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1 bg-transparent border-white/10 hover:bg-white/5">Cancel</Button>
        <Button type="submit" disabled={saving} className="flex-1">
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Save Item"}
        </Button>
      </div>
    </form>
  );
}
