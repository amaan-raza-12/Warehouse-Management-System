import { useTenant } from "@/components/providers/TenantProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { useCallback, useMemo } from "react";

const API_BASE_URL = process.env.NEXT_PUBLIC_WMS_API_URL || "http://localhost:5232/api";

export function useApi() {
  const { tenantId } = useTenant();
  const { supabaseUser } = useAuth();

  const fetchWithTenant = useCallback(async (endpoint: string, options?: RequestInit) => {
    const headers = new Headers(options?.headers);
    headers.set("Content-Type", "application/json");
    
    // Inject the Tenant Context explicitly (used until JWTs are fully propagated)
    if (tenantId) {
      headers.set("X-Tenant-ID", tenantId);
    }
    
    // Inject User ID for authorization (RequirePermissionAttribute needs this)
    if (supabaseUser?.id) {
      headers.set("X-User-ID", supabaseUser.id);
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || `API Error: ${response.status}`);
    }

    return data.data;
  }, [tenantId, supabaseUser?.id]);

  return useMemo(() => ({
    get: (endpoint: string, options?: Omit<RequestInit, "method">) => 
      fetchWithTenant(endpoint, { ...options, method: "GET" }),
    post: (endpoint: string, body: any, options?: Omit<RequestInit, "method" | "body">) => 
      fetchWithTenant(endpoint, { ...options, method: "POST", body: JSON.stringify(body) }),
    put: (endpoint: string, body: any, options?: Omit<RequestInit, "method" | "body">) => 
      fetchWithTenant(endpoint, { ...options, method: "PUT", body: JSON.stringify(body) }),
    patch: (endpoint: string, body: any, options?: Omit<RequestInit, "method" | "body">) => 
      fetchWithTenant(endpoint, { ...options, method: "PATCH", body: JSON.stringify(body) }),
    delete: (endpoint: string, options?: Omit<RequestInit, "method">) => 
      fetchWithTenant(endpoint, { ...options, method: "DELETE" }),
  }), [fetchWithTenant]);
}
