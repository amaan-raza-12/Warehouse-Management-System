"use client";

import { useAuth } from "@/components/providers/AuthProvider";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ShieldAlert } from "lucide-react";

interface PermissionGateProps {
  /** The permission key to check (matches sidebar nav item ID and backend Permissions constant) */
  permission: string;
  children: React.ReactNode;
  /** Optional fallback component. If not provided, redirects to dashboard with a message. */
  fallback?: React.ReactNode;
}

/**
 * Wraps a page or section to enforce permission-based access control.
 * Admins always pass. Non-admin users are checked against their permissions map.
 * 
 * Usage:
 *   <PermissionGate permission="receiving">
 *     <ReceivingPageContent />
 *   </PermissionGate>
 */
export function PermissionGate({ permission, children, fallback }: PermissionGateProps) {
  const { currentUser, isLoading } = useAuth();
  const router = useRouter();

  // While loading, show nothing (the layout skeleton handles this)
  if (isLoading) {
    return null;
  }

  // If no user profile, the AuthProvider will handle redirect
  if (!currentUser) {
    return null;
  }

  // Admins bypass all permission checks
  if (currentUser.isAdmin) {
    return <>{children}</>;
  }

  // Check the specific permission
  const hasPermission = currentUser.permissions[permission] === true;

  if (hasPermission) {
    return <>{children}</>;
  }

  // No permission — show fallback or default denied view
  if (fallback) {
    return <>{fallback}</>;
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center px-6">
      <div className="h-16 w-16 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
        <ShieldAlert className="h-8 w-8 text-rose-400" />
      </div>
      <h2 className="text-xl font-bold text-white">Access Restricted</h2>
      <p className="text-sm text-zinc-400 max-w-md">
        You don&apos;t have permission to access this module. 
        Contact your administrator to update your role permissions.
      </p>
      <button
        onClick={() => router.push("/")}
        className="mt-4 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-all"
      >
        Back to Dashboard
      </button>
    </div>
  );
}
