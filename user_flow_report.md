# WMS Application: User Flow & System Logic Report

This report provides a deep-dive analysis of the **Navexa WMS** application structure, user roles, subscription tiers, and core functional flows as implemented in the codebase.

---

## 1. User Roles & Identity Matrix
The system uses a combination of identity-level flags (`IsAdmin`) and behavioral labels (`RoleLabel`) to define access.

| Role | Identification | Access Capabilities |
| :--- | :--- | :--- |
| **Owner** | `OwnerId` in `Tenant` record | Full billing control, ability to delete the tenant, and initial "Super Admin" powers. |
| **Admin** | `IsAdmin: true` in `Profile` | Manage users/invitations, edit warehouse maps, configure global settings, and override stock. |
| **Staff / User** | `IsAdmin: false` in `Profile` | Daily operations: Receiving, Picking, and viewing Inventory. Restricted from system settings. |

> [!NOTE]
> Roles are assigned during the **Invitation Flow**. The roles are stored as a JSON string in the `Invitation` and then mapped to a `Profile` upon the first login.

---

## 2. Multi-Tenant SaaS Tiers
The application is designed for multi-tenant scaling with three distinct subscription tiers defined in `Wms.Domain/Entities/Tenant.cs`.

*   **🥈 Silver (Base)**: Standard WMS features with 0% base discount on processing/services.
*   **🥇 Gold (Pro)**: Advanced reporting and 10% base discount.
*   **💎 Diamond (Enterprise)**: Priority support and 20% base discount on all transactions.

---

## 3. Core Operational Flows (Step-by-Step)

### A. Tenant Onboarding & Team Setup
1.  **Creation**: A `Tenant` record is generated with a unique `TenantId` (GUID).
2.  **Invitation**: The Owner uses `ApiInvitationsController` to invite team members via Email.
3.  **Role Mapping**: Permissions are serialized into `RoleSettingsDto`.
4.  **Profile Activation**: When the invited user logs in via Supabase Auth, the system checks for a pending `Invitation` and creates a permanent `Profile` linked to the `TenantId`.

### B. Inventory Lifecycle (The "Movements" Engine)
The system uses the `StockMovementService` to ensure ACID compliance during inventory changes.

1.  **Receipt**: `ReceiveAsync` creates a `Movement` (Type: Receipt) and increments/creates a `Stock` record.
2.  **Putaway**: `PutawayAsync` atomicly removes quantity from a "Receipt/Ghost" location and adds it to a permanent Rack position.
3.  **Picking**: `PickAsync` validates availability using `GetAvailableQuantity()` before committing the removal.
4.  **Adjustment**: Used for cycle counting; requires a "Reason" for the audit trail.

### C. Real-Time Synchronization Flow
The frontend uses the `useRealtime` hook to bridge the gap between backend state and user view.
1.  **Subscription**: The UI subscribes to the `Movements` or `Stock` table via Supabase channels.
2.  **Isolation**: The hook automatically applies a `filter` (e.g., `tenant_id=eq.{ID}`) to prevent data leakage between tenants.
3.  **Reconnection**: If the socket drops, the hook fires a "Refresh" event to re-fetch all data from the .NET API, ensuring zero data loss.

---

## 4. Logical Audit: Identified Gaps & Potential Breaks

During the code review, the following areas were identified as potential "breaks" or areas for hardening:

### ⚠️ Granular Permissions Gap
While `Profile` has a `PermissionsJson` field, the current implementation primarily uses the binary `IsAdmin` flag. 
*   **Risk**: A user who needs to "Pick" but not "Receive" currently cannot be restricted unless logic is added to specific controllers.

### ⚠️ Exception Propagation
In `ApiInvitationsController`, most errors are caught by a generic `catch (Exception ex)`.
*   **Potential Error**: If a user is invited twice, the backend throws an `InvalidOperationException`. The frontend might show a generic "500 Internal Server Error" instead of a helpful "This user is already invited" message.

### ⚠️ Subscription Feature Flags
Tiers (Gold/Diamond) currently only modify a `BaseDiscount` field. 
*   **Logic Break**: There is no "Gatekeeping" logic in the controllers to prevent a **Silver** tenant from using high-end features (like advanced reports) if requested directly via the API.

---

## 5. Summary of Key Functions
*   **`TenantProvider.GetTenantId()`**: The heartbeat of the multi-tenancy, extracting the ID from the `X-Tenant-ID` header.
*   **`WmsDbContext.hasQueryFilter`**: Automatically injects global filters so a tenant *never* sees another tenant's data.
*   **`Movement.Create...()`**: Domain factory methods that enforce valid business state before a record even hits the database.
