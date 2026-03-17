"use client";

import { useState, Suspense } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter, useSearchParams } from "next/navigation";
import { User, Mail, Lock, Eye, EyeOff, Warehouse, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const API_BASE_URL = process.env.NEXT_PUBLIC_WMS_API_URL || "http://localhost:5232/api";

function SetupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tenantId = searchParams.get("tenantId") || "00000000-0000-0000-0000-000000000001";
  
  const [form, setForm] = useState({ staffName: "", email: "", password: "", confirmPassword: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      setError("Passwords don't match.");
      return;
    }
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Step 1: Create the Supabase user (no email confirmation required)
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: { 
          emailRedirectTo: undefined,
          data: { staff_name: form.staffName }
        }
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      const userId = signUpData.user?.id;
      if (!userId) {
        setError("Failed to create account. Please try again.");
        return;
      }

      // Step 2: Create the Owner Profile in our backend
      const response = await fetch(`${API_BASE_URL}/apiauth/setup-owner`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Tenant-ID": tenantId,
        },
        body: JSON.stringify({
          staffName: form.staffName,
          email: form.email,
          userId: userId,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        // If profile creation fails, sign out to keep things clean
        await supabase.auth.signOut();
        setError(result.message || "Failed to set up owner profile. You may already be set up — try logging in.");
        return;
      }

      // Step 3: Sign in (signUp might not auto-sign-in if email confirmation is ON)
      await supabase.auth.signInWithPassword({ email: form.email, password: form.password });

      router.push("/");
      router.refresh();
    } catch (err) {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/20 rounded-full px-3 py-1 text-xs text-indigo-400 font-medium mb-4">
          <Warehouse className="h-3 w-3" />
          First-Time Setup
        </div>
        <h1 className="text-2xl font-bold text-white">Set up your warehouse</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Create your owner account to get started. This only happens once.
        </p>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-3 rounded-xl bg-rose-500/10 border border-rose-500/20 p-4 text-sm text-rose-400">
          <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSetup} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="staffName" className="text-sm font-medium text-zinc-300">Your Name</Label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <Input
              id="staffName"
              type="text"
              placeholder="John Smith"
              required
              value={form.staffName}
              onChange={(e) => setForm({ ...form, staffName: e.target.value })}
              className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-zinc-600 focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="email" className="text-sm font-medium text-zinc-300">Email Address</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <Input
              id="email"
              type="email"
              placeholder="owner@warehouse.com"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-zinc-600 focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="password" className="text-sm font-medium text-zinc-300">Password</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Min. 8 chars"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="pl-10 pr-8 bg-white/5 border-white/10 text-white placeholder:text-zinc-600 focus:border-indigo-500"
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
              >
                {showPassword ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirmPassword" className="text-sm font-medium text-zinc-300">Confirm</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
              <Input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                placeholder="Same password"
                required
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-zinc-600 focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        <Button
          type="submit"
          disabled={loading}
          className="w-full h-11 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl shadow-lg shadow-indigo-600/20"
        >
          {loading ? "Setting up your warehouse..." : "Create Owner Account & Get Started"}
        </Button>
      </form>
    </div>
  );
}

export default function SetupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="animate-spin h-8 w-8 border-2 border-indigo-500 border-t-transparent rounded-full" /></div>}>
      <SetupContent />
    </Suspense>
  );
}
