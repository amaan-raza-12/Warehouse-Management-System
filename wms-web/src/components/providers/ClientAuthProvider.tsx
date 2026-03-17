"use client";

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";

interface ClientProfile {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  tier: string;
  discountPercent: number;
  addressLine1: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  country: string | null;
}

interface ClientAuthContextType {
  clientUser: ClientProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  token: string | null;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const ClientAuthContext = createContext<ClientAuthContextType | undefined>(undefined);

const API_BASE_URL = process.env.NEXT_PUBLIC_WMS_API_URL || "http://localhost:5232/api";
const TOKEN_KEY = "wms_client_token";

export function ClientAuthProvider({ children }: { children: ReactNode }) {
  const [clientUser, setClientUser] = useState<ClientProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchProfile = useCallback(async (authToken: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/apiclientportal/profile`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) {
        setClientUser(null);
        return false;
      }
      const data = await res.json();
      if (data.success && data.data) {
        setClientUser(data.data);
        return true;
      }
      setClientUser(null);
      return false;
    } catch {
      setClientUser(null);
      return false;
    }
  }, []);

  // Initialize from localStorage token
  useEffect(() => {
    const stored = localStorage.getItem(TOKEN_KEY);
    if (stored) {
      setToken(stored);
      fetchProfile(stored).then((ok) => {
        if (!ok) {
          localStorage.removeItem(TOKEN_KEY);
          setToken(null);
        }
        setIsLoading(false);
      });
    } else {
      setIsLoading(false);
    }
  }, [fetchProfile]);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/apiclientauth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        return { success: false, error: data.message || "Invalid email or password." };
      }

      const jwt = data.data.token;
      localStorage.setItem(TOKEN_KEY, jwt);
      setToken(jwt);
      await fetchProfile(jwt);
      return { success: true };
    } catch {
      return { success: false, error: "An unexpected error occurred." };
    }
  }, [fetchProfile]);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setClientUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (token) await fetchProfile(token);
  }, [token, fetchProfile]);

  return (
    <ClientAuthContext.Provider value={{
      clientUser,
      isLoading,
      isAuthenticated: !!clientUser && !!token,
      token,
      login,
      logout,
      refreshProfile,
    }}>
      {children}
    </ClientAuthContext.Provider>
  );
}

export function useClientAuth() {
  const context = useContext(ClientAuthContext);
  if (context === undefined) {
    throw new Error("useClientAuth must be used within a ClientAuthProvider");
  }
  return context;
}
