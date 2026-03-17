"use client";

import { motion } from "framer-motion";
import {
  Users,
  UserPlus,
  RefreshCw,
  Shield,
  ShieldOff,
  MailCheck,
  MailX,
  Loader2,
  AlertCircle,
  Trash2,
} from "lucide-react";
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
import { Checkbox } from "@/components/ui/checkbox";
import { useEffect, useState, useCallback } from "react";
import { useApi } from "@/lib/api";
import { useAuth } from "@/components/providers/AuthProvider";

interface ProfileDto {
  id: number;
  userId: string;
  staffName: string;
  roleLabel: string;
  isAdmin: boolean;
  permissions: Record<string, boolean>;
  createdAt: string;
}

interface InvitationDto {
  id: number;
  staffName: string;
  email: string;
  status: string;
  tempPassword: string;
  createdAt: string;
}

const AVAILABLE_PERMISSIONS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "receiving", label: "Receiving" },
  { id: "picking", label: "Picking" },
  { id: "orders", label: "Orders" },
  { id: "inventory", label: "Inventory" },
  { id: "map", label: "Sections Map" },
  { id: "items", label: "Items" },
  { id: "customers", label: "Customers" },
  { id: "users", label: "Team & Users" },
  { id: "settings", label: "Settings" }
];

export default function UsersPage() {
  const [profiles, setProfiles] = useState<ProfileDto[]>([]);
  const [invitations, setInvitations] = useState<InvitationDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"members" | "invitations">("members");
  const api = useApi();
  const { isLoading: isAuthLoading } = useAuth();

  const [formData, setFormData] = useState({ 
    staffName: "", 
    email: "", 
    roleLabel: "Staff", 
    isAdmin: false,
    permissions: AVAILABLE_PERMISSIONS.reduce((acc, p) => ({ ...acc, [p.id]: true }), {} as Record<string, boolean>)
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [profileData, invData] = await Promise.all([
        api.get("/apiusers"),
        api.get("/apiinvitations"),
      ]);
      setProfiles(profileData);
      setInvitations(invData);
    } catch (err: any) {
      setError(err.message || "Failed to load team data");
    } finally {
      setLoading(false);
    }
  }, [api]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/apiinvitations", formData);
      setIsDialogOpen(false);
      setFormData({ 
        staffName: "", 
        email: "", 
        roleLabel: "Staff", 
        isAdmin: false,
        permissions: AVAILABLE_PERMISSIONS.reduce((acc, p) => ({ ...acc, [p.id]: true }), {} as Record<string, boolean>)
      });
      fetchData();
    } catch (err: any) {
      setError(err.message || "Failed to send invitation");
    } finally {
      setSaving(false);
    }
  };

  const handleRevokeInvitation = async (id: number) => {
    try {
      await api.delete(`/apiinvitations/${id}`);
      fetchData();
    } catch (err: any) {
      setError(err.message || "Failed to revoke invitation");
    }
  };

  useEffect(() => { 
    if (!isAuthLoading) {
      fetchData(); 
    }
  }, [fetchData, isAuthLoading]);

  const statusColors: Record<string, string> = {
    Pending: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    Accepted: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    Expired: "bg-zinc-500/10 text-muted-foreground border-zinc-700",
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-y-auto overflow-x-hidden pt-8 px-8 pb-12 flex flex-col">
        {/* Header */}
        <header className="mb-10 flex items-center justify-between shrink-0">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <h1 className="text-3xl font-bold tracking-tight text-white">Team & Users</h1>
            <p className="text-muted-foreground">Manage team members, roles, and onboarding invitations.</p>
          </motion.div>

          <div className="flex items-center gap-4">
            <Button
              variant="outline" size="icon"
              onClick={fetchData} disabled={loading}
              className="h-10 w-10 rounded-xl bg-white/5 border-white/10 text-white"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </Button>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger render={
                <Button className="h-10 gap-2 rounded-xl bg-primary px-6 font-semibold shadow-lg shadow-primary/20 hover:bg-primary/90">
                  <UserPlus className="h-4 w-4" /> Invite Member
                </Button>
              } />
              <DialogContent className="bg-zinc-900 border-white/10 text-white sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Invite a Team Member</DialogTitle>
                  <DialogDescription className="text-muted-foreground">
                    Send an invitation with a temporary access password.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleInvite} className="space-y-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <UILabel htmlFor="staffName">Staff Name</UILabel>
                      <Input
                        id="staffName" placeholder="John Doe" required
                        value={formData.staffName}
                        onChange={(e) => setFormData({ ...formData, staffName: e.target.value })}
                        className="bg-white/5 border-white/10"
                      />
                    </div>
                    <div className="space-y-2">
                      <UILabel htmlFor="email">Email Address</UILabel>
                      <Input
                        id="email" type="email" required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="bg-white/5 border-white/10"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <UILabel htmlFor="role">Role Label</UILabel>
                    <Input
                      id="role" placeholder="Staff, Manager, etc."
                      value={formData.roleLabel}
                      onChange={(e) => setFormData({ ...formData, roleLabel: e.target.value })}
                      className="bg-white/5 border-white/10"
                    />
                  </div>
                  <div className="flex items-center space-x-2 pt-1 pb-2 border-b border-white/10">
                    <Checkbox
                      id="isAdmin"
                      checked={formData.isAdmin}
                      onCheckedChange={(v) => setFormData({ ...formData, isAdmin: !!v })}
                    />
                    <label htmlFor="isAdmin" className="text-sm font-medium">Grant Admin Access (Full Permissions)</label>
                  </div>
                  
                  {!formData.isAdmin && (
                    <div className="space-y-3 pt-2">
                      <UILabel>Granular Permissions</UILabel>
                      <div className="grid grid-cols-2 gap-3 max-h-[160px] overflow-y-auto custom-scrollbar p-1">
                        {AVAILABLE_PERMISSIONS.map((perm) => (
                          <div key={perm.id} className="flex items-center space-x-2 bg-white/5 p-2 rounded-lg border border-white/5">
                            <Checkbox
                              id={`perm-${perm.id}`}
                              checked={formData.permissions[perm.id] ?? false}
                              onCheckedChange={(v) => setFormData({
                                ...formData,
                                permissions: { ...formData.permissions, [perm.id]: !!v }
                              })}
                            />
                            <label htmlFor={`perm-${perm.id}`} className="text-xs font-medium cursor-pointer leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                              {perm.label}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <DialogFooter className="pt-4">
                    <Button type="submit" disabled={saving} className="w-full h-11">
                      {saving ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> : <MailCheck className="mr-2 h-4 w-4" />}
                      Send Invitation
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </header>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex gap-3 items-center text-red-500 shrink-0">
            <AlertCircle className="h-5 w-5" />
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 mb-6 shrink-0">
          {["members", "invitations"].map((t) => (
            <button
              key={t}
              onClick={() => setActiveTab(t as typeof activeTab)}
              className={`px-5 py-2 rounded-xl text-sm font-medium transition-all capitalize
                ${activeTab === t ? "bg-primary text-white shadow-lg shadow-primary/20" : "bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-white"}`}
            >
              {t === "members" ? `Team Members (${profiles.length})` : `Invitations (${invitations.length})`}
            </button>
          ))}
        </div>

        <motion.div
          key={activeTab}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bento-card flex-1 flex flex-col min-h-0"
        >
          {loading ? (
            <div className="flex items-center justify-center flex-1 flex-col gap-4 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin" />
              <p className="text-sm">Loading team data...</p>
            </div>
          ) : activeTab === "members" ? (
            profiles.length === 0 ? (
              <div className="flex flex-col items-center justify-center flex-1 text-center text-muted-foreground">
                <Users className="h-12 w-12 mb-4 opacity-20" />
                <h3 className="text-lg font-medium text-white mb-1">No team members found</h3>
                <p className="text-sm">Invite people to join your workspace.</p>
              </div>
            ) : (
              <div className="overflow-auto custom-scrollbar flex-1">
                <Table>
                  <TableHeader className="bg-zinc-950/20 sticky top-0 z-10 backdrop-blur-md">
                    <TableRow className="hover:bg-transparent border-white/10">
                      <TableHead>Staff Name</TableHead>
                      <TableHead>User ID</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead className="text-center">Access Level</TableHead>
                      <TableHead>Joined</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {profiles.map((p) => (
                      <TableRow key={p.id} className="border-white/5 hover:bg-white/5">
                        <TableCell className="font-medium text-white">{p.staffName || "Unknown"}</TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">{p.userId}</TableCell>
                        <TableCell className="font-medium text-white">{p.roleLabel}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className={p.isAdmin ? "bg-purple-500/10 text-purple-400 border-purple-500/20" : "bg-white/5 text-muted-foreground"}>
                            {p.isAdmin ? <><Shield className="inline h-3 w-3 mr-1" />Admin</> : <><ShieldOff className="inline h-3 w-3 mr-1" />Staff</>}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {new Date(p.createdAt).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )
          ) : (
            invitations.length === 0 ? (
              <div className="flex flex-col items-center justify-center flex-1 text-center text-muted-foreground">
                <MailX className="h-12 w-12 mb-4 opacity-20" />
                <h3 className="text-lg font-medium text-white mb-1">No invitations sent</h3>
                <p className="text-sm">Click &quot;Invite Member&quot; to onboard your team.</p>
              </div>
            ) : (
              <div className="overflow-auto custom-scrollbar flex-1">
                <Table>
                  <TableHeader className="bg-zinc-950/20 sticky top-0 z-10 backdrop-blur-md">
                    <TableRow className="hover:bg-transparent border-white/10">
                      <TableHead>Staff Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                      <TableHead>Temp Password</TableHead>
                      <TableHead>Sent At</TableHead>
                      <TableHead className="w-[60px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invitations.map((inv) => (
                      <TableRow key={inv.id} className="border-white/5 hover:bg-white/5">
                        <TableCell className="font-medium text-white">{inv.staffName || "Unknown"}</TableCell>
                        <TableCell className="text-muted-foreground">{inv.email}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className={statusColors[inv.status] ?? "bg-white/5"}>
                            {inv.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-sm text-muted-foreground">{inv.tempPassword}</TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {new Date(inv.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          {inv.status === "Pending" && (
                            <Button
                              variant="ghost" size="icon"
                              className="h-8 w-8 text-rose-400 hover:bg-rose-500/10 hover:text-rose-400"
                              onClick={() => handleRevokeInvitation(inv.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )
          )}
        </motion.div>
      </main>
    </div>
  );
}
