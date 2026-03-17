"use client";

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useTenant } from "@/components/providers/TenantProvider";

interface ProfileDto {
  id: number;
  userId: string;
  tenantId: string;
  staffName: string;
  roleLabel: string;
  isAdmin: boolean;
  permissions: Record<string, boolean>;
  createdAt: string;
}

interface AuthContextType {
  supabaseUser: User | null;
  currentUser: ProfileDto | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const API_BASE_URL = process.env.NEXT_PUBLIC_WMS_API_URL || "http://localhost:5232/api";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [supabaseUser, setSupabaseUser] = useState<User | null>(null);
  const [currentUser, setCurrentUser] = useState<ProfileDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { tenantId, setTenantId } = useTenant();
  const router = useRouter();

  const fetchProfile = useCallback(async (user: User) => {
    try {
      const response = await fetch(`${API_BASE_URL}/apiusers/me`, {
        headers: {
          "X-Tenant-ID": tenantId ?? "00000000-0000-0000-0000-000000000001",
          "X-User-ID": user.id,
        },
      });

      if (!response.ok) {
        // Profile not found — could be new worker or owner not set up yet
        setCurrentUser(null);
        return;
      }

      const data = await response.json();
      if (data.success) {
        setCurrentUser(data.data);
        if (data.data.tenantId) {
          setTenantId(data.data.tenantId);
        }
      }
    } catch (err) {
      console.error("Failed to fetch user profile:", err);
      setCurrentUser(null);
    }
  }, [tenantId]);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setSupabaseUser(null);
    setCurrentUser(null);
    router.push("/login");
  }, [router]);

  const refreshProfile = useCallback(async () => {
    if (supabaseUser) {
      await fetchProfile(supabaseUser);
    }
  }, [supabaseUser, fetchProfile]);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      const user = session?.user ?? null;
      setSupabaseUser(user);
      if (user) {
        await fetchProfile(user);
      }
      setIsLoading(false);
    });

    // Listen for auth state changes (login, logout, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      const user = session?.user ?? null;
      setSupabaseUser(user);

      if (user && event === "SIGNED_IN") {
        await fetchProfile(user);
      } else if (event === "SIGNED_OUT") {
        setCurrentUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [fetchProfile]);

  return (
    <AuthContext.Provider value={{
      supabaseUser,
      currentUser,
      isLoading,
      isAuthenticated: !!supabaseUser,
      logout,
      refreshProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
