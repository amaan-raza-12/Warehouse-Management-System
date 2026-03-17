"use client";

import { useState, Suspense } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const API_BASE_URL = process.env.NEXT_PUBLIC_WMS_API_URL || "http://localhost:5232/api";
const TENANT_ID = "00000000-0000-0000-0000-000000000001";

function FirstLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const emailFromQuery = searchParams.get("email") ?? "";

  const [step, setStep] = useState<"enter-temp" | "set-password">("enter-temp");
  const [email, setEmail] = useState(emailFromQuery);
  const [tempPassword, setTempPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invitationData, setInvitationData] = useState<any>(null);

  // Step 1: Validate temp password against backend invitation
  const handleVerifyTemp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Step 1a: Sign up in Supabase with the temp password to get a userId
      // (if already signed up, signInWithPassword will work)
      let userId: string | undefined;

      // Try to create Supabase account with temp password first
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password: tempPassword,
      });

      if (signUpData.user) {
        userId = signUpData.user.id;
      } else if (signUpError) {
        // User may already exist — try signing in
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password: tempPassword,
        });
        if (signInError || !signInData.user) {
          setError("Could not verify your account. Please check your email and temporary password.");
          return;
        }
        userId = signInData.user.id;
      }

      if (!userId) {
        setError("Could not get your user ID. Please try again.");
        return;
      }

      // Step 1b: Validate temp password against our backend invitation
      const response = await fetch(`${API_BASE_URL}/apiauth/accept-invitation`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Tenant-ID": TENANT_ID,
        },
        body: JSON.stringify({ email, tempPassword, userId }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        await supabase.auth.signOut();
        setError(result.message || "Invalid temporary password. Please contact your warehouse owner.");
        return;
      }

      // ✅ Invitation accepted, profile created
      setInvitationData({ userId, ...result.data });
      setStep("set-password");
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Set permanent password
  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
      if (updateError) {
        setError(updateError.message);
        return;
      }
      // Redirect to dashboard — session is active
      router.push("/");
      router.refresh();
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (step === "set-password") {
    return (
      <div>
        <div className="mb-6">
          <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-3 py-1 text-xs text-emerald-400 font-medium mb-4 w-fit">
            <CheckCircle className="h-3 w-3" />
            Identity Verified
          </div>
          <h1 className="text-2xl font-bold text-white">Set your password</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Welcome, <span className="text-white font-medium">{invitationData?.staffName}</span>! 
            Choose a secure password to protect your account.
          </p>
        </div>

        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-xl bg-rose-500/10 border border-rose-500/20 p-4 text-sm text-rose-400">
            <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSetPassword} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="newPassword" className="text-sm font-medium text-zinc-300">New Password</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
              <Input
                id="newPassword"
                type={showPassword ? "text" : "password"}
                placeholder="Min. 8 characters"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="pl-10 pr-10 bg-white/5 border-white/10 text-white placeholder:text-zinc-600 focus:border-indigo-500"
              />
              <button type="button" tabIndex={-1} onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300">
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirmPassword" className="text-sm font-medium text-zinc-300">Confirm Password</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
              <Input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                placeholder="Same password again"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-zinc-600 focus:border-indigo-500"
              />
            </div>
          </div>
          <Button type="submit" disabled={loading}
            className="w-full h-11 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl">
            {loading ? "Saving..." : "Set Password & Enter Dashboard"}
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 rounded-full px-3 py-1 text-xs text-amber-400 font-medium mb-4 w-fit">
          <KeyRound className="h-3 w-3" />
          First Login
        </div>
        <h1 className="text-2xl font-bold text-white">Enter your temporary password</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Use the temporary password provided by your warehouse owner to get started.
        </p>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-3 rounded-xl bg-rose-500/10 border border-rose-500/20 p-4 text-sm text-rose-400">
          <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleVerifyTemp} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email" className="text-sm font-medium text-zinc-300">Your Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@warehouse.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="bg-white/5 border-white/10 text-white placeholder:text-zinc-600 focus:border-indigo-500"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tempPassword" className="text-sm font-medium text-zinc-300">Temporary Password</Label>
          <div className="relative">
            <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <Input
              id="tempPassword"
              type={showPassword ? "text" : "password"}
              placeholder="Enter temp password"
              required
              value={tempPassword}
              onChange={(e) => setTempPassword(e.target.value)}
              className="pl-10 pr-10 bg-white/5 border-white/10 text-white placeholder:text-zinc-600 focus:border-indigo-500"
            />
            <button type="button" tabIndex={-1} onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300">
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <p className="text-xs text-zinc-500">The default temporary password is: <code className="text-zinc-300 bg-white/5 px-1 rounded">password</code></p>
        </div>

        <Button type="submit" disabled={loading}
          className="w-full h-11 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl">
          {loading ? "Verifying..." : "Verify & Continue"}
        </Button>
      </form>
    </div>
  );
}

export default function FirstLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="animate-spin h-8 w-8 border-2 border-indigo-500 border-t-transparent rounded-full" /></div>}>
      <FirstLoginContent />
    </Suspense>
  );
}
