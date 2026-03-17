"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useRef, useCallback } from "react";
import { useApi } from "@/lib/api";
import { useRealtime } from "@/hooks/useRealtime";
import { useTenant } from "@/components/providers/TenantProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label as UILabel } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Save,
  RefreshCw,
  AlertCircle,
  LayoutDashboard,
  Zap,
  Plus,
  List,
  X,
  MapPin,
  Printer,
  Pencil,
  Trash2,
  AlertTriangle,
} from "lucide-react";

export interface ApiLocationLayoutDto {
  locationCode: string;
  originalLocationCode?: string;
  locationName?: string;
  mapX: number | null;
  mapY: number | null;
  mapW: number | null;
  mapH: number | null;
  mapType: string | null;
  capacity?: number;
}

export interface ApiLocationSearchDto {
  locationCode: string;
  occupancy: number;
  occupancyRate: number;
}

interface WarehouseDto {
  id: number;
  code: string;
  name: string;
}

export function InteractiveMap() {
  const [layouts, setLayouts] = useState<ApiLocationLayoutDto[]>([]);
  const [heatmaps, setHeatmaps] = useState<ApiLocationSearchDto[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [liveFlash, setLiveFlash] = useState(false);
  const [showSectionList, setShowSectionList] = useState(false);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [addingSaving, setAddingSaving] = useState(false);
  const isFirstLoad = useRef(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const api = useApi();
  const { tenantId } = useTenant();

  const GRID_SIZE = 40;
  const NODE_WIDTH = 5 * GRID_SIZE;  // 200px
  const NODE_HEIGHT = 3 * GRID_SIZE; // 120px

  // Utility to snap a value to the nearest grid point
  const snapToGrid = (v: number) => Math.round(v / GRID_SIZE) * GRID_SIZE;

  // ─── Edit/Delete State ───
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedSection, setSelectedSection] = useState<string | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [editForm, setEditForm] = useState({ name: "", capacity: "" });
  const [editSaving, setEditSaving] = useState(false);
  const [deleteSaving, setDeleteSaving] = useState(false);

  const [formData, setFormData] = useState({
    code: "",
    name: "",
    isPickable: true,
    isReceivable: true,
    capacity: "100",
  });

  const fetchData = useCallback(async () => {
    try {
      if (isFirstLoad.current) setLoading(true);
      setError(null);

      const [layoutData, searchData, whData] = await Promise.all([
        api.get("/apiwarehousemap/layout"),
        api.get("/apiwarehousemap/search"),
        api.get("/apiwarehouses"),
      ]);

      // Snap all loaded positions to the grid so legacy values align perfectly
      setLayouts(
        layoutData.map((loc: ApiLocationLayoutDto) => ({
          ...loc,
          mapX: snapToGrid(loc.mapX || 0),
          mapY: snapToGrid(loc.mapY || 0),
          mapW: NODE_WIDTH,
          mapH: NODE_HEIGHT,
        }))
      );
      setHeatmaps(searchData);
      setWarehouses(whData);

      if (!isFirstLoad.current) {
        setLiveFlash(true);
        setTimeout(() => setLiveFlash(false), 2000);
      }
      isFirstLoad.current = false;
    } catch (err: any) {
      setError(err.message || "Failed to load map data");
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    fetchData();
  }, []);

  // Live updates
  useRealtime({
    table: "Stock",
    filter: `tenant_id=eq.${tenantId}`,
    onDataChange: fetchData,
  });
  useRealtime({
    table: "Movements",
    filter: `tenant_id=eq.${tenantId}`,
    onDataChange: fetchData,
  });

  const handleDragEnd = (code: string, info: any) => {
    if (!isEditMode) return;
    setLayouts((prev) =>
      prev.map((loc) => {
        if (loc.locationCode === code) {
          const newX = snapToGrid((loc.mapX || 0) + info.offset.x);
          const newY = snapToGrid((loc.mapY || 0) + info.offset.y);
          return {
            ...loc,
            mapX: Math.max(0, newX),
            mapY: Math.max(0, newY),
          };
        }
        return loc;
      })
    );
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);

      const payload = layouts.map((l) => ({
        locationCode: l.locationCode,
        originalLocationCode: l.locationCode,
        mapX: l.mapX,
        mapY: l.mapY,
        mapW: l.mapW,
        mapH: l.mapH,
        mapType: l.mapType,
      }));

      await api.post("/apiwarehousemap/layout", payload);
      setSuccess("Layout saved successfully!");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message || "Failed to save layout");
    } finally {
      setSaving(false);
    }
  };

  const handleAddSection = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingSaving(true);
    setError(null);

    try {
      // 1. Create the section in the backend
      await api.post("/apilocations", {
        ...formData,
        warehouseId: warehouses.length > 0 ? warehouses[0].id : 1,
        capacity: parseInt(formData.capacity),
      });

      // 2. Add the new section to the map at a visible default position
      const containerWidth = containerRef.current?.clientWidth || 800;
      const containerHeight = containerRef.current?.clientHeight || 600;
      const newLayout: ApiLocationLayoutDto = {
        locationCode: formData.code,
        locationName: formData.name,
        mapX: snapToGrid(containerWidth / 2 - NODE_WIDTH / 2),
        mapY: snapToGrid(containerHeight / 2 - NODE_HEIGHT / 2),
        mapW: NODE_WIDTH,
        mapH: NODE_HEIGHT,
        mapType: "rack",
        capacity: parseInt(formData.capacity),
      };

      setLayouts((prev) => [...prev, newLayout]);

      // 3. Reset form & close dialog
      setFormData({
        code: "",
        name: "",
        isPickable: true,
        isReceivable: true,
        capacity: "100",
      });
      setIsAddDialogOpen(false);
      setSuccess(
        `Section "${formData.code}" created! Drag it to position, then Save Layout.`
      );
      setTimeout(() => setSuccess(null), 5000);
    } catch (err: any) {
      setError(err.message || "Failed to create section");
    } finally {
      setAddingSaving(false);
    }
  };

  // ─── Edit Section ───
  const handleOpenEdit = (code: string) => {
    const section = layouts.find(l => l.locationCode === code);
    if (section) {
      setSelectedSection(code);
      setEditForm({
        name: section.locationName || "",
        capacity: String(section.capacity || 100),
      });
      setIsEditDialogOpen(true);
    }
  };

  const handleSaveEdit = async () => {
    if (!selectedSection) return;
    setEditSaving(true);
    setError(null);
    try {
      await api.put(`/apilocations/${encodeURIComponent(selectedSection)}`, {
        name: editForm.name,
        capacity: parseInt(editForm.capacity),
      });
      // Update local state
      setLayouts(prev => prev.map(l =>
        l.locationCode === selectedSection
          ? { ...l, locationName: editForm.name, capacity: parseInt(editForm.capacity) }
          : l
      ));
      setIsEditDialogOpen(false);
      setSelectedSection(null);
      setSuccess(`Section "${selectedSection}" updated!`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message || "Failed to update section");
    } finally {
      setEditSaving(false);
    }
  };

  // ─── Delete Section ───
  const handleOpenDelete = (code: string) => {
    setSelectedSection(code);
    setIsDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!selectedSection) return;
    setDeleteSaving(true);
    setError(null);
    try {
      await api.delete(`/apilocations/${encodeURIComponent(selectedSection)}`);
      setLayouts(prev => prev.filter(l => l.locationCode !== selectedSection));
      setIsDeleteConfirmOpen(false);
      setSuccess(`Section "${selectedSection}" deleted.`);
      setSelectedSection(null);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message || "Failed to delete section");
      setIsDeleteConfirmOpen(false);
    } finally {
      setDeleteSaving(false);
    }
  };

  const handlePrintLabel = (code: string, name: string) => {
    const url = `${process.env.NEXT_PUBLIC_WMS_API_URL || "http://localhost:5242"}/api/apireports/location-label?locationCode=${encodeURIComponent(code)}&locationName=${encodeURIComponent(name)}&warehouseCode=WH-01`;
    window.open(url, "_blank");
  };

  const getHeatmapColor = (code: string) => {
    const heat = heatmaps.find((h) => h.locationCode === code);
    if (!heat || heat.occupancyRate === 0)
      return "bg-white/5 border-white/10";
    if (heat.occupancyRate > 90)
      return "bg-rose-500/20 border-rose-500/50 shadow-rose-500/20";
    if (heat.occupancyRate > 50)
      return "bg-amber-500/20 border-amber-500/50 shadow-amber-500/20";
    return "bg-emerald-500/20 border-emerald-500/50 shadow-emerald-500/20";
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground flex-col gap-4 animate-pulse">
        <LayoutDashboard className="h-12 w-12 opacity-20" />
        <p>Loading Sections Map...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full relative">
      {/* Header */}
      <div className="flex justify-between items-center mb-4 shrink-0 relative z-10 px-6 pt-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Sections Map</h2>
          <p className="text-muted-foreground text-sm flex items-center gap-4 mt-1">
            Manage warehouse sections. Drag nodes to position, then save.
            <span className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-emerald-500/20 border border-emerald-500/50" />
              Available
            </span>
            <span className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-amber-500/20 border border-amber-500/50" />
              Filling
            </span>
            <span className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500/20 border border-rose-500/50" />
              Full
            </span>
            <AnimatePresence>
              {liveFlash && (
                <motion.span
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-xs text-emerald-400 flex items-center gap-1 font-medium"
                >
                  <Zap className="h-3 w-3" />
                  Map updated
                </motion.span>
              )}
            </AnimatePresence>
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Section List Toggle */}
          <Button
            variant="outline"
            onClick={() => setShowSectionList(!showSectionList)}
            className={`h-10 px-4 rounded-xl border-white/10 ${showSectionList ? "bg-primary/20 text-primary border-primary/30" : "bg-white/5"}`}
          >
            <List className="h-4 w-4 mr-2" />
            Sections ({layouts.length})
          </Button>

          {/* Add Section Dialog */}
          {isEditMode && (
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger render={
                <Button className="h-10 gap-2 rounded-xl bg-primary px-6 font-semibold shadow-lg shadow-primary/20 hover:bg-primary/90">
                  <Plus className="h-4 w-4" />
                  Add Section
                </Button>
              } />
            <DialogContent className="bg-zinc-900 border-white/10 text-white sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Add New Section</DialogTitle>
                <DialogDescription className="text-muted-foreground">
                  Define a storage section. It will appear on the map for positioning.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleAddSection} className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <UILabel htmlFor="section-code">Code</UILabel>
                    <Input
                      id="section-code"
                      required
                      placeholder="A-01-01"
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                      className="bg-white/5 border-white/10"
                    />
                  </div>
                  <div className="space-y-2">
                    <UILabel htmlFor="section-name">Friendly Name</UILabel>
                    <Input
                      id="section-name"
                      required
                      placeholder="Aisle 1 Row 1"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="bg-white/5 border-white/10"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <UILabel htmlFor="section-capacity">Capacity (Units)</UILabel>
                    <Input
                      id="section-capacity"
                      type="number"
                      required
                      value={formData.capacity}
                      onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                      className="bg-white/5 border-white/10"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-3 pt-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="section-pickable"
                      checked={formData.isPickable}
                      onCheckedChange={(checked) => setFormData({ ...formData, isPickable: !!checked })}
                    />
                    <label htmlFor="section-pickable" className="text-sm font-medium leading-none">
                      Available for Picking
                    </label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="section-receivable"
                      checked={formData.isReceivable}
                      onCheckedChange={(checked) => setFormData({ ...formData, isReceivable: !!checked })}
                    />
                    <label htmlFor="section-receivable" className="text-sm font-medium leading-none">
                      Available for Receiving
                    </label>
                  </div>
                </div>
                <DialogFooter className="pt-4">
                  <Button type="submit" disabled={addingSaving} className="w-full h-11">
                    {addingSaving ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                    Create Section
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
            </Dialog>
          )}

          <Button
            variant={isEditMode ? "default" : "outline"}
            onClick={() => {
              if (isEditMode) {
                setIsEditMode(false);
                fetchData(); // Reset layout changes
              } else {
                setIsEditMode(true);
              }
            }}
            disabled={saving}
            className={`h-10 px-4 rounded-xl ${isEditMode ? "bg-indigo-600 hover:bg-indigo-700 text-white border-transparent" : "bg-white/5 border-white/10"}`}
          >
            <Pencil className="h-4 w-4 mr-2" />
            {isEditMode ? "Cancel Editing" : "Edit Mode"}
          </Button>

          {isEditMode && (
            <Button
              onClick={async () => {
                await handleSave();
                setIsEditMode(false);
              }}
              disabled={saving}
              className="h-10 px-6 rounded-xl bg-primary font-semibold shadow-lg shadow-primary/20 hover:bg-primary/90"
            >
              <Save className={`h-4 w-4 mr-2 ${saving ? "animate-pulse" : ""}`} />
              {saving ? "Saving..." : "Save Layout"}
            </Button>
          )}
        </div>
      </div>

      {/* Feedback Banners */}
      {error && (
        <div className="mx-6 mb-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex gap-3 items-center text-red-500 shrink-0 z-10 relative">
          <AlertCircle className="h-5 w-5" />
          <p className="text-sm">{error}</p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setError(null)}
            className="ml-auto h-6 w-6 p-0 text-red-400 hover:text-red-300"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}

      {success && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="mx-6 mb-3 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex gap-3 items-center text-emerald-400 shrink-0 z-10 relative"
        >
          <Zap className="h-5 w-5" />
          <p className="text-sm">{success}</p>
        </motion.div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 min-h-0 px-6 pb-6 gap-4">
        {/* Section List Sidebar */}
        <AnimatePresence>
          {showSectionList && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 280, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="shrink-0 overflow-hidden"
            >
              <div className="w-[280px] h-full bg-zinc-900/60 border border-white/5 rounded-2xl flex flex-col overflow-hidden">
                <div className="p-4 border-b border-white/5 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">
                    All Sections
                  </h3>
                  <Badge
                    variant="secondary"
                    className="bg-primary/10 text-primary text-xs"
                  >
                    {layouts.length}
                  </Badge>
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1">
                  {layouts.length === 0 ? (
                    <div className="text-center text-muted-foreground p-6 text-sm">
                      <MapPin className="h-8 w-8 mx-auto mb-2 opacity-20" />
                      No sections yet. Click "Add Section" to create one.
                    </div>
                  ) : (
                    layouts.map((loc) => {
                      const heat = heatmaps.find(
                        (h) => h.locationCode === loc.locationCode
                      );
                      return (
                        <div
                          key={loc.locationCode}
                          className={`flex items-center justify-between p-3 rounded-xl hover:bg-white/5 transition-colors group ${selectedSection === loc.locationCode ? 'bg-primary/10 border border-primary/30' : ''}`}
                        >
                          <div className="flex-1 min-w-0">
                            <p className="font-mono font-bold text-primary text-sm truncate">
                              {loc.locationCode}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {loc.locationName || "Unnamed"}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {heat && heat.occupancyRate > 0 && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-black/40 text-white/90">
                                {heat.occupancyRate.toFixed(0)}%
                              </span>
                            )}
                            {isEditMode && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleOpenEdit(loc.locationCode)}
                                  className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-primary transition-opacity"
                                  title="Edit Section"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleOpenDelete(loc.locationCode)}
                                  className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-rose-400 transition-opacity"
                                  title="Delete Section"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                handlePrintLabel(
                                  loc.locationCode,
                                  loc.locationName || ""
                                )
                              }
                              className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-primary transition-opacity"
                              title="Print Label"
                            >
                              <Printer className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Grid Canvas Area */}
        <div
          className="flex-1 relative overflow-hidden bg-zinc-950 rounded-2xl border border-white/5 overflow-x-auto custom-scrollbar shadow-inner"
          style={{
            backgroundImage:
              "radial-gradient(circle at 0px 0px, rgba(255,255,255,0.07) 1.5px, transparent 1.5px)",
            backgroundSize: "40px 40px",
          }}
        >
          <div className="absolute inset-0" ref={containerRef}>
            {layouts.map((loc) => (
              <motion.div
                key={loc.locationCode}
                drag={isEditMode}
                dragConstraints={containerRef}
                dragElastic={0}
                dragMomentum={false}
                onDragEnd={(e, info) =>
                  handleDragEnd(loc.locationCode, info)
                }
                initial={{ x: loc.mapX || 0, y: loc.mapY || 0 }}
                animate={{ x: loc.mapX || 0, y: loc.mapY || 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                style={{
                  width: NODE_WIDTH,
                  height: NODE_HEIGHT,
                  position: "absolute",
                  top: 0,
                  left: 0,
                }}
                className={`
                  ${isEditMode ? "cursor-grab active:cursor-grabbing" : "cursor-default"}
                  shadow-xl rounded-xl border backdrop-blur-md
                  flex flex-col items-center justify-center text-center p-2
                  ${getHeatmapColor(loc.locationCode)}
                  ${selectedSection === loc.locationCode && isEditMode ? 'ring-2 ring-primary ring-offset-1 ring-offset-zinc-950' : ''}
                  transition-shadow ${isEditMode ? "hover:ring-2 hover:ring-white/20" : ""}
                  group/node relative
                `}
                onClick={() => isEditMode && setSelectedSection(loc.locationCode === selectedSection ? null : loc.locationCode)}
              >
                <span className="font-mono font-bold text-white text-lg tracking-wider drop-shadow-md">
                  {loc.locationCode}
                </span>
                <span className="text-xs text-white/70 font-medium truncate w-full">
                  {loc.locationName}
                </span>

                {/* Quick action buttons on hover */}
                {isEditMode && (
                  <div className="absolute -top-2 -right-2 flex gap-1 opacity-0 group-hover/node:opacity-100 transition-opacity z-20">
                    <button
                      onClick={(e) => { e.stopPropagation(); handleOpenEdit(loc.locationCode); }}
                      className="h-6 w-6 rounded-full bg-indigo-600 hover:bg-indigo-500 flex items-center justify-center shadow-lg"
                      title="Edit"
                    >
                      <Pencil className="h-3 w-3 text-white" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleOpenDelete(loc.locationCode); }}
                      className="h-6 w-6 rounded-full bg-rose-600 hover:bg-rose-500 flex items-center justify-center shadow-lg"
                      title="Delete"
                    >
                      <Trash2 className="h-3 w-3 text-white" />
                    </button>
                  </div>
                )}

                {/* Heatmap Overlay */}
                {(() => {
                  const heat = heatmaps.find(
                    (h) => h.locationCode === loc.locationCode
                  );
                  if (heat && heat.occupancyRate > 0) {
                    return (
                      <div className="absolute bottom-2 left-0 right-0 flex justify-center">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-black/40 text-white/90">
                          {heat.occupancyRate.toFixed(0)}% Full
                        </span>
                      </div>
                    );
                  }
                  return null;
                })()}
              </motion.div>
            ))}

            {/* Empty state overlay */}
            {layouts.length === 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground">
                <MapPin className="h-16 w-16 mb-4 opacity-10" />
                <h3 className="text-lg font-medium text-white/60 mb-1">
                  No sections on the map
                </h3>
                <p className="text-sm text-white/40 max-w-sm text-center">
                  Click "Add Section" to create your first warehouse section.
                  It will appear here for drag-and-drop positioning.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── Edit Section Dialog ─── */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="bg-zinc-900 border-white/10 text-white sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="h-4 w-4 text-indigo-400" />
              Edit Section — {selectedSection}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Update the section's name and capacity.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <UILabel>Friendly Name</UILabel>
              <Input
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                placeholder="e.g. Aisle 2 Shelf B"
                className="bg-white/5 border-white/10"
              />
            </div>
            <div className="space-y-2">
              <UILabel>Capacity (Units)</UILabel>
              <Input
                type="number"
                value={editForm.capacity}
                onChange={(e) => setEditForm({ ...editForm, capacity: e.target.value })}
                className="bg-white/5 border-white/10"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)} className="border-white/10">
              Cancel
            </Button>
            <Button onClick={handleSaveEdit} disabled={editSaving} className="bg-indigo-600 hover:bg-indigo-700">
              {editSaving ? <RefreshCw className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Delete Confirmation Dialog ─── */}
      <Dialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
        <DialogContent className="bg-zinc-900 border-white/10 text-white sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-400">
              <AlertTriangle className="h-5 w-5" />
              Delete Section
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Are you sure you want to delete <strong className="text-white">{selectedSection}</strong>?
              This action cannot be undone. Sections with active stock cannot be deleted.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-4">
            <Button variant="outline" onClick={() => setIsDeleteConfirmOpen(false)} className="border-white/10">
              Cancel
            </Button>
            <Button onClick={handleConfirmDelete} disabled={deleteSaving} className="bg-rose-600 hover:bg-rose-700">
              {deleteSaving ? <RefreshCw className="h-4 w-4 animate-spin mr-2" /> : <Trash2 className="h-4 w-4 mr-2" />}
              Delete Permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
