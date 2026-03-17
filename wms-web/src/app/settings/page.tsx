"use client";

import { motion } from "framer-motion";
import {
  Settings,
  Save,
  RefreshCw,
  Building2,
  Globe,
  Shield,
  ChevronRight,
  CheckCircle,
  Percent,
} from "lucide-react";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState, useCallback } from "react";
import { useApi } from "@/lib/api";
import { useAuth } from "@/components/providers/AuthProvider";
import { Label as UILabel } from "@/components/ui/label";

interface SettingDto {
  id: number;
  key: string;
  value: string;
  group: string;
  description: string | null;
}

const SETTING_DEFAULTS: Record<string, { label: string; placeholder: string; group: string }> = {
  "general.company_name":    { label: "Company Name",      placeholder: "My Warehouse Co.", group: "General" },
  "general.currency":        { label: "Currency Code",     placeholder: "USD",              group: "General" },
  "general.timezone":        { label: "Timezone",          placeholder: "America/New_York",     group: "Regional" },
  "general.date_format":     { label: "Date Format",       placeholder: "MM/DD/YYYY",       group: "Regional" },
  "general.low_stock_alert": { label: "Low Stock Threshold", placeholder: "10",             group: "General" },
  "security.session_timeout":{ label: "Session Timeout (min)", placeholder: "60",           group: "Security" },
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"General" | "Regional" | "Security" | "Discounts">("General");
  const [discounts, setDiscounts] = useState({ free: 0, silver: 0, gold: 0, diamond: 0 });
  const [loadingDiscounts, setLoadingDiscounts] = useState(false);
  const [savingDiscounts, setSavingDiscounts] = useState(false);
  const api = useApi();
  const { isLoading: isAuthLoading } = useAuth();

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      const data: SettingDto[] = await api.get("/apisettings");
      const map: Record<string, string> = {};
      data.forEach((s) => (map[s.key] = s.value));
      // Fill defaults for any missing
      Object.entries(SETTING_DEFAULTS).forEach(([key, meta]) => {
        if (!map[key]) map[key] = meta.placeholder;
      });
      setSettings(map);
    } catch {
      // seed defaults locally if endpoint fails
      const map: Record<string, string> = {};
      Object.entries(SETTING_DEFAULTS).forEach(([key, meta]) => (map[key] = meta.placeholder));
      setSettings(map);
    } finally {
      setLoading(false);
    }
  }, [api]);

  const fetchDiscounts = useCallback(async () => {
    try {
      setLoadingDiscounts(true);
      const data = await api.get("/apidiscounts/global");
      setDiscounts(data);
    } catch {
      // Fallback
      setDiscounts({ free: 0, silver: 0, gold: 0, diamond: 0 });
    } finally {
      setLoadingDiscounts(false);
    }
  }, [api]);

  useEffect(() => { 
    if (!isAuthLoading) {
      fetchSettings(); 
      fetchDiscounts();
    }
  }, [fetchSettings, fetchDiscounts, isAuthLoading]);

  const handleSave = async (key: string) => {
    setSaving(key);
    try {
      await api.put(`/apisettings/${key}`, { value: settings[key] });
      setSaved(key);
      setTimeout(() => setSaved(null), 2000);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(null);
    }
  };

  const tabFields = Object.entries(SETTING_DEFAULTS).filter(([, meta]) => meta.group === activeTab);
  const tabs: Array<"General" | "Regional" | "Security" | "Discounts"> = ["General", "Regional", "Security", "Discounts"];
  const tabIcons = { General: Building2, Regional: Globe, Security: Shield, Discounts: Percent };

  const handleSaveDiscounts = async () => {
    setSavingDiscounts(true);
    try {
      await api.put("/apidiscounts/global", discounts);
      setSaved("discounts");
      setTimeout(() => setSaved(null), 2000);
    } catch (e) {
      console.error(e);
    } finally {
      setSavingDiscounts(false);
    }
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-y-auto overflow-x-hidden pt-8 px-8 pb-12 flex flex-col">
        <header className="mb-10 flex items-center justify-between shrink-0">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <h1 className="text-3xl font-bold tracking-tight text-white">Settings</h1>
            <p className="text-muted-foreground">Manage tenant-wide configuration and preferences.</p>
          </motion.div>
          <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 px-3 py-1">
            <Settings className="mr-2 h-3 w-3" /> Admin Panel
          </Badge>
        </header>

        <div className="flex gap-8 flex-1 min-h-0">
          {/* Sidebar nav */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="w-52 shrink-0 flex flex-col gap-1"
          >
            {tabs.map((tab) => {
              const Icon = tabIcons[tab];
              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all w-full text-left
                    ${activeTab === tab
                      ? "bg-white/10 text-white"
                      : "text-muted-foreground hover:bg-white/5 hover:text-white"
                    }`}
                >
                  <span className="flex items-center gap-3"><Icon className="h-4 w-4" />{tab}</span>
                  {activeTab === tab && <ChevronRight className="h-4 w-4 text-primary" />}
                </button>
              );
            })}
          </motion.div>

          {/* Form panel */}
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="bento-card flex-1 p-6 flex flex-col gap-6 overflow-y-auto"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-white/5 shrink-0">
              {(() => { const Icon = tabIcons[activeTab]; return <Icon className="h-5 w-5 text-primary" />; })()}
              <h2 className="text-lg font-semibold text-white">{activeTab} Settings</h2>
            </div>

            {activeTab === "Discounts" ? (
              loadingDiscounts ? (
                <div className="flex items-center justify-center flex-1">
                  <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <div className="flex flex-col gap-6">
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    {["free", "silver", "gold", "diamond"].map((tier) => (
                      <div key={tier} className="space-y-2">
                        <UILabel className="text-sm text-muted-foreground capitalize">{tier} Tier Discount (%)</UILabel>
                        <div className="flex gap-2 relative">
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            value={discounts[tier as keyof typeof discounts] ?? 0}
                            onChange={(e) => setDiscounts((prev) => ({ ...prev, [tier]: parseFloat(e.target.value) || 0 }))}
                            className="bg-white/5 border-white/10 flex-1 pl-10"
                          />
                          <Percent className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end pt-4 border-t border-white/5">
                    <Button onClick={handleSaveDiscounts} disabled={savingDiscounts} className="gap-2 shrink-0">
                      {savingDiscounts ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      {saved === "discounts" ? "Saved!" : "Save Discounts"}
                    </Button>
                  </div>
                </div>
              )
            ) : loading ? (
              <div className="flex items-center justify-center flex-1">
                <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {tabFields.map(([key, meta]) => (
                  <div key={key} className="space-y-2">
                    <UILabel className="text-sm text-muted-foreground">{meta.label}</UILabel>
                    <div className="flex gap-2">
                      <Input
                        value={settings[key] ?? ""}
                        onChange={(e) => setSettings((prev) => ({ ...prev, [key]: e.target.value }))}
                        placeholder={meta.placeholder}
                        className="bg-white/5 border-white/10 flex-1"
                      />
                      <Button
                        size="icon"
                        className="h-10 w-10 shrink-0 rounded-xl"
                        onClick={() => handleSave(key)}
                        disabled={saving === key}
                      >
                        {saved === key ? (
                          <CheckCircle className="h-4 w-4 text-emerald-400" />
                        ) : saving === key ? (
                          <RefreshCw className="h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    {meta.placeholder && (
                      <p className="text-xs text-muted-foreground">e.g., {meta.placeholder}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
