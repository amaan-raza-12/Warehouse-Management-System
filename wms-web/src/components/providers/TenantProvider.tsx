"use client";

import { createContext, useContext, useState, ReactNode } from "react";

interface TenantContextType {
  tenantId: string | null;
  setTenantId: (id: string | null) => void;
}

const TenantContext = createContext<TenantContextType | undefined>(undefined);

export function TenantProvider({ children }: { children: ReactNode }) {
  // Default to the predefined "Master" TenantId used in our .NET backend for dev testing
  const [tenantId, setTenantId] = useState<string | null>("00000000-0000-0000-0000-000000000001");

  return (
    <TenantContext.Provider value={{ tenantId, setTenantId }}>
      {children}
    </TenantContext.Provider>
  );
}

export function useTenant() {
  const context = useContext(TenantContext);
  if (context === undefined) {
    throw new Error("useTenant must be used within a TenantProvider");
  }
  return context;
}
