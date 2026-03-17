"use client";

import { motion } from "framer-motion";
import { 
  Users, 
  Search,
  Plus,
  Loader2,
  AlertCircle,
  RefreshCw,
  Phone,
  Mail,
  MapPin,
  Upload,
  Check,
  FileSpreadsheet,
  CheckCircle2,
  XCircle,
  Download,
  Key,
  Shield,
  ShieldOff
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
import { useAuth } from "@/components/providers/AuthProvider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label as UILabel } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Papa from "papaparse";

interface CustomerDto {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  tier: string;
}

interface CsvCustomerRow {
  name: string;
  email?: string;
  phone?: string;
  taxId?: string;
}

interface BulkImportResult {
  totalProcessed: number;
  totalCreated: number;
  errors: string[];
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<string | number>("manual");
  const api = useApi();
  const { isLoading: isAuthLoading } = useAuth();

  const [formData, setFormData] = useState<{
    name: string;
    email: string;
    phone: string;
    taxId: string;
    tier: string;
  }>({
    name: "",
    email: "",
    phone: "",
    taxId: "",
    tier: "Free"
  });

  // Bulk CSV state
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [parsedCustomers, setParsedCustomers] = useState<CsvCustomerRow[]>([]);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [bulkResult, setBulkResult] = useState<BulkImportResult | null>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);

  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.get("/apicustomers");
      setCustomers(data);
    } catch (err: any) {
      setError(err.message || "Failed to load customers");
    } finally {
      setLoading(false);
    }
  }, [api]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/apicustomers", formData);
      setIsDialogOpen(false);
      setFormData({ name: "", email: "", phone: "", taxId: "", tier: "Free" });
      fetchCustomers();
    } catch (err: any) {
      setError(err.message || "Failed to create customer");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateTier = async (id: number, newTier: string) => {
    try {
      await api.patch(`/apicustomers/${id}/tier`, `"${newTier}"`);
      setCustomers(customers.map(c => c.id === id ? { ...c, tier: newTier } : c));
    } catch (err: any) {
      setError(err.message || "Failed to update tier");
    }
  };

  // Portal management state
  const [portalStatus, setPortalStatus] = useState<Record<number, boolean>>({});
  const [portalLoading, setPortalLoading] = useState<number | null>(null);

  const handleEnablePortal = async (customerId: number) => {
    const password = prompt("Set a portal password for this client (min 8 chars):");
    if (!password || password.length < 8) {
      if (password !== null) alert("Password must be at least 8 characters.");
      return;
    }
    setPortalLoading(customerId);
    try {
      await api.post(`/apicustomers/${customerId}/enable-portal`, { password });
      setPortalStatus(prev => ({ ...prev, [customerId]: true }));
    } catch (err: any) {
      setError(err.message || "Failed to enable portal");
    } finally {
      setPortalLoading(null);
    }
  };

  const handleDisablePortal = async (customerId: number) => {
    if (!confirm("Disable portal access for this client?")) return;
    setPortalLoading(customerId);
    try {
      await api.post(`/apicustomers/${customerId}/disable-portal`, {});
      setPortalStatus(prev => ({ ...prev, [customerId]: false }));
    } catch (err: any) {
      setError(err.message || "Failed to disable portal");
    } finally {
      setPortalLoading(null);
    }
  };

  const handleResetPortalPassword = async (customerId: number) => {
    const password = prompt("Enter new portal password for this client (min 8 chars):");
    if (!password || password.length < 8) {
      if (password !== null) alert("Password must be at least 8 characters.");
      return;
    }
    setPortalLoading(customerId);
    try {
      await api.post(`/apicustomers/${customerId}/reset-portal-password`, { password });
      alert("Portal password has been reset.");
    } catch (err: any) {
      setError(err.message || "Failed to reset password");
    } finally {
      setPortalLoading(null);
    }
  };

  const handleCsvFileChange = (file: File | null) => {
    setCsvFile(file);
    setParsedCustomers([]);
    setCsvErrors([]);
    setBulkResult(null);

    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const errors: string[] = [];
        const customers: CsvCustomerRow[] = [];

        results.data.forEach((row: any, index: number) => {
          const name = (row.name || row.Name || row.NAME || "").trim();
          const email = (row.email || row.Email || row.EMAIL || "").trim();
          const phone = (row.phone || row.Phone || row.PHONE || "").trim();
          const taxId = (row.taxId || row.TaxId || row.TAXID || row.taxid || row.gst || row.GST || "").trim();

          if (!name) {
            errors.push(`Row ${index + 1}: Missing Name.`);
            return;
          }

          customers.push({
            name,
            email: email || undefined,
            phone: phone || undefined,
            taxId: taxId || undefined,
          });
        });

        setParsedCustomers(customers);
        setCsvErrors(errors);
      },
      error: (err) => {
        setCsvErrors([`Failed to parse CSV: ${err.message}`]);
      },
    });
  };

  const handleBulkImport = async () => {
    if (parsedCustomers.length === 0) return;
    setBulkSaving(true);
    setBulkResult(null);
    try {
      const payload = {
        customers: parsedCustomers.map((c) => ({
          name: c.name,
          email: c.email || null,
          phone: c.phone || null,
          taxId: c.taxId || null,
        })),
      };
      const res = await api.post("/apicustomers/bulk", payload);
      setBulkResult(res.data);
      fetchCustomers();
    } catch (err: any) {
      setCsvErrors([err.message || "Bulk import failed."]);
    } finally {
      setBulkSaving(false);
    }
  };

  const downloadCsvTemplate = () => {
    const header = "name,email,phone,taxId";
    const sample = "Acme Corporation,orders@acme.com,555-0100,GST123456\nBeta Industries,info@beta.io,555-0200,";
    const blob = new Blob([header + "\n" + sample], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bulk_customers_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetBulkState = () => {
    setCsvFile(null);
    setParsedCustomers([]);
    setCsvErrors([]);
    setBulkResult(null);
    if (csvInputRef.current) csvInputRef.current.value = "";
  };

  useEffect(() => {
    if (!isAuthLoading) {
      fetchCustomers();
    }
  }, [fetchCustomers, isAuthLoading]);

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.email && c.email.toLowerCase().includes(searchQuery.toLowerCase()))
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
            <h1 className="text-3xl font-bold tracking-tight text-white">Customers</h1>
            <p className="text-muted-foreground">Manage client billing and shipping information.</p>
          </motion.div>
          
          <div className="flex items-center gap-4">
            <Button 
              variant="outline" 
              size="icon" 
              onClick={fetchCustomers} 
              disabled={loading}
              className="h-10 w-10 rounded-xl bg-white/5 border-white/10 text-white"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-muted-foreground' : ''}`} />
            </Button>
            
            <div className="relative w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input 
                placeholder="Search Customers..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 rounded-xl bg-white/5 pl-10 ring-1 ring-white/10 text-white"
              />
            </div>
            
            <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) { resetBulkState(); setActiveTab("manual"); } }}>
              <DialogTrigger render={
                <Button className="h-10 gap-2 rounded-xl bg-primary px-6 font-semibold shadow-lg shadow-primary/20 hover:bg-primary/90">
                  <Plus className="h-4 w-4" />
                  Add Customer
                </Button>
              } />
              <DialogContent className="bg-zinc-900 border-white/10 text-white sm:max-w-[550px]">
                <DialogHeader>
                  <DialogTitle>Add Customers</DialogTitle>
                  <DialogDescription className="text-muted-foreground">
                    Add a single customer or import many at once via CSV.
                  </DialogDescription>
                </DialogHeader>
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList className="w-full bg-zinc-800/50">
                    <TabsTrigger value="manual" className="flex-1 gap-1.5"><Plus className="h-3.5 w-3.5" />Manual Entry</TabsTrigger>
                    <TabsTrigger value="bulk" className="flex-1 gap-1.5"><FileSpreadsheet className="h-3.5 w-3.5" />Bulk Upload</TabsTrigger>
                  </TabsList>

                  {/* ── Manual Entry Tab ── */}
                  <TabsContent value="manual">
                    <form onSubmit={handleCreate} className="space-y-4 py-4">
                      <div className="space-y-2">
                        <UILabel htmlFor="name">Company Name</UILabel>
                        <Input id="name" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="bg-white/5 border-white/10" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <UILabel htmlFor="email">Email</UILabel>
                          <Input id="email" type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="bg-white/5 border-white/10" />
                        </div>
                        <div className="space-y-2">
                          <UILabel htmlFor="phone">Phone</UILabel>
                          <Input id="phone" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="bg-white/5 border-white/10" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <UILabel htmlFor="taxId">Tax ID / GST</UILabel>
                          <Input id="taxId" placeholder="Optional" value={formData.taxId} onChange={e => setFormData({...formData, taxId: e.target.value})} className="bg-white/5 border-white/10" />
                        </div>
                        <div className="space-y-2">
                          <UILabel>Client Tier</UILabel>
                          <Select value={formData.tier} onValueChange={(val: any) => setFormData({...formData, tier: val})}>
                            <SelectTrigger className="bg-white/5 border-white/10 h-10 rounded-xl">
                              <SelectValue placeholder="Select Tier" />
                            </SelectTrigger>
                            <SelectContent className="bg-zinc-900 border-white/10">
                              <SelectItem value="Free">⚪ Free</SelectItem>
                              <SelectItem value="Silver">🥈 Silver</SelectItem>
                              <SelectItem value="Gold">🥇 Gold</SelectItem>
                              <SelectItem value="Diamond">💎 Diamond</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <DialogFooter className="pt-4">
                        <Button type="submit" disabled={saving} className="w-full h-11">
                          {saving ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                          Create Customer
                        </Button>
                      </DialogFooter>
                    </form>
                  </TabsContent>

                  {/* ── Bulk Upload Tab ── */}
                  <TabsContent value="bulk">
                    <div className="space-y-4 py-4">
                      {/* Template download */}
                      <div className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10">
                        <div>
                          <p className="text-sm font-medium">CSV Template</p>
                          <p className="text-xs text-muted-foreground">Columns: name, email, phone, taxId</p>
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
                            <p className="text-xs text-muted-foreground">{parsedCustomers.length} customers parsed</p>
                            <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); resetBulkState(); }} className="h-6 text-red-400 text-xs">Remove File</Button>
                          </>
                        ) : (
                          <>
                            <Upload className="h-10 w-10 text-muted-foreground" />
                            <p className="text-sm text-muted-foreground">Click to select a <span className="text-primary font-medium">.csv</span> file</p>
                            <p className="text-xs text-muted-foreground">Max recommended: 500 customers per import</p>
                          </>
                        )}
                        <input ref={csvInputRef} type="file" accept=".csv" className="hidden" onChange={e => handleCsvFileChange(e.target.files?.[0] || null)} />
                      </div>

                      {/* Parse Errors */}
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

                      {/* Preview Table */}
                      {parsedCustomers.length > 0 && !bulkResult && (
                        <div className="rounded-xl border border-white/10 overflow-hidden max-h-48 overflow-y-auto custom-scrollbar">
                          <Table>
                            <TableHeader className="bg-zinc-800/50 sticky top-0">
                              <TableRow className="hover:bg-transparent border-white/10">
                                <TableHead className="text-xs w-8">#</TableHead>
                                <TableHead className="text-xs">Name</TableHead>
                                <TableHead className="text-xs">Email</TableHead>
                                <TableHead className="text-xs">Phone</TableHead>
                                <TableHead className="text-xs">Tax ID</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {parsedCustomers.slice(0, 50).map((c, i) => (
                                <TableRow key={i} className="border-white/5 hover:bg-white/5">
                                  <TableCell className="text-xs text-muted-foreground">{i + 1}</TableCell>
                                  <TableCell className="text-xs font-medium text-white">{c.name}</TableCell>
                                  <TableCell className="text-xs text-muted-foreground">{c.email || "—"}</TableCell>
                                  <TableCell className="text-xs text-muted-foreground">{c.phone || "—"}</TableCell>
                                  <TableCell className="text-xs text-muted-foreground">{c.taxId || "—"}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                          {parsedCustomers.length > 50 && (
                            <p className="text-xs text-center text-muted-foreground py-2">Showing 50 of {parsedCustomers.length} customers</p>
                          )}
                        </div>
                      )}

                      {/* Bulk Result */}
                      {bulkResult && (
                        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 space-y-2">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                            <p className="text-sm font-semibold text-emerald-400">Import Complete</p>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <p className="text-muted-foreground">Customers Processed: <span className="text-white font-medium">{bulkResult.totalProcessed}</span></p>
                            <p className="text-muted-foreground">Customers Created: <span className="text-emerald-400 font-medium">{bulkResult.totalCreated}</span></p>
                          </div>
                          {bulkResult.errors.length > 0 && (
                            <div className="mt-2 max-h-24 overflow-y-auto custom-scrollbar">
                              {bulkResult.errors.map((err, i) => (
                                <p key={i} className="text-xs text-amber-400">⚠ {err}</p>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Import Button */}
                      {parsedCustomers.length > 0 && !bulkResult && (
                        <Button onClick={handleBulkImport} disabled={bulkSaving} className="w-full h-11 gap-2">
                          {bulkSaving ? (
                            <><Loader2 className="h-4 w-4 animate-spin" />Importing {parsedCustomers.length} customers...</>
                          ) : (
                            <><Upload className="h-4 w-4" />Import {parsedCustomers.length} Customers</>
                          )}
                        </Button>
                      )}

                      {bulkResult && (
                        <Button onClick={() => { resetBulkState(); setIsDialogOpen(false); }} className="w-full h-11 gap-2">
                          <Check className="h-4 w-4" />
                          Done
                        </Button>
                      )}
                    </div>
                  </TabsContent>
                </Tabs>
              </DialogContent>
            </Dialog>
          </div>
        </header>

        {error && (
          <div className="mb-8 p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex gap-3 items-center text-red-500 shrink-0">
            <AlertCircle className="h-5 w-5" />
            <p className="text-sm">{error}</p>
            <Button variant="outline" size="sm" onClick={fetchCustomers} className="ml-auto text-red-500 border-red-500/50 hover:bg-red-500/10">Retry</Button>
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
              <Badge variant="secondary" className="bg-primary/10 text-primary hover:bg-primary/20 cursor-pointer">Active Client Roster</Badge>
            </div>
            <div className="text-xs text-muted-foreground font-mono">
              Count: {filteredCustomers.length}
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center flex-1 flex-col gap-4 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin" />
              <p className="text-sm">Fetching customers...</p>
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-6 text-muted-foreground">
              <Users className="h-12 w-12 mb-4 opacity-20" />
              <h3 className="text-lg font-medium text-white mb-1">No customers found</h3>
              <p className="text-sm max-w-sm">
                Start building your client list.
              </p>
            </div>
          ) : (
             <div className="overflow-auto custom-scrollbar flex-1">
              <Table>
                <TableHeader className="bg-zinc-950/20 sticky top-0 z-10 backdrop-blur-md">
                  <TableRow className="hover:bg-transparent border-white/10">
                    <TableHead className="min-w-[250px]">Company Name</TableHead>
                    <TableHead className="min-w-[200px]">Contact Info</TableHead>
                    <TableHead className="w-[150px]">Client Tier</TableHead>
                    <TableHead className="min-w-[250px]">Address</TableHead>
                    <TableHead className="w-[160px] text-center">Portal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCustomers.map((c) => (
                    <TableRow key={c.id} className="border-white/5 hover:bg-white/5 group transition-colors">
                      <TableCell className="font-medium text-white text-lg">
                        {c.name}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1 text-sm text-muted-foreground">
                          {c.email && (
                            <span className="flex items-center gap-2"><Mail className="h-3 w-3" /> {c.email}</span>
                          )}
                          {c.phone && (
                            <span className="flex items-center gap-2"><Phone className="h-3 w-3" /> {c.phone}</span>
                          )}
                          {!c.email && !c.phone && <span className="opacity-50 italic">No contact info</span>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Select value={c.tier} onValueChange={(val: any) => handleUpdateTier(c.id, val)}>
                          <SelectTrigger className="h-8 bg-white/5 border-white/10 text-xs w-[120px] rounded-xl overflow-hidden text-ellipsis whitespace-nowrap px-2">
                            <span className="truncate block pr-4">
                              {c.tier === "Free" ? "⚪ " : c.tier === "Silver" ? "🥈 " : c.tier === "Gold" ? "🥇 " : "💎 "} {c.tier}
                            </span>
                          </SelectTrigger>
                          <SelectContent className="bg-zinc-900 border-white/10 text-xs">
                            <SelectItem value="Free">⚪ Free</SelectItem>
                            <SelectItem value="Silver">🥈 Silver</SelectItem>
                            <SelectItem value="Gold">🥇 Gold</SelectItem>
                            <SelectItem value="Diamond">💎 Diamond</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-start gap-2 text-muted-foreground text-sm">
                           <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                           <span className="truncate max-w-[250px]">{c.address || "No address provided"}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        {portalLoading === c.id ? (
                          <Loader2 className="h-4 w-4 animate-spin mx-auto text-zinc-400" />
                        ) : portalStatus[c.id] ? (
                          <div className="flex items-center justify-center gap-1">
                            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 cursor-pointer" onClick={() => handleDisablePortal(c.id)}>
                              <Shield className="h-3 w-3 mr-1" />ON
                            </Badge>
                            <button onClick={() => handleResetPortalPassword(c.id)} className="text-zinc-500 hover:text-amber-400 p-1" title="Reset Password">
                              <Key className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <Badge variant="outline" className="bg-zinc-500/10 text-zinc-500 border-zinc-500/20 cursor-pointer hover:bg-emerald-500/10 hover:text-emerald-400 hover:border-emerald-500/20 transition-colors" onClick={() => c.email ? handleEnablePortal(c.id) : alert('Customer must have an email to enable portal.')}>
                            <ShieldOff className="h-3 w-3 mr-1" />OFF
                          </Badge>
                        )}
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
