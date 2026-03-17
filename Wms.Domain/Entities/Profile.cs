using System.Text.Json;

namespace Wms.Domain.Entities;

public class Profile : Common.Entity
{
    public Guid UserId { get; private set; } // Maps to Supabase Auth UUID
    public string Email { get; private set; } = string.Empty;
    public string StaffName { get; private set; }
    public string RoleLabel { get; private set; }
    public bool IsAdmin { get; private set; }
    public string PermissionsJson { get; private set; } // Stored as JSONB in DB

    private Profile() { } // EF Core

    public Profile(Guid userId, string email, string staffName, string roleLabel, bool isAdmin, Dictionary<string, bool> permissions)
    {
        UserId = userId;
        Email = email;
        StaffName = staffName;
        RoleLabel = roleLabel;
        IsAdmin = isAdmin;
        SetPermissions(permissions);
    }

    public void UpdateRole(string roleLabel, bool isAdmin)
    {
        RoleLabel = roleLabel;
        IsAdmin = isAdmin;
        SetUpdatedAt();
    }

    public void SetPermissions(Dictionary<string, bool> permissions)
    {
        PermissionsJson = JsonSerializer.Serialize(permissions);
        SetUpdatedAt();
    }

    public Dictionary<string, bool> GetPermissions()
    {
        if (string.IsNullOrEmpty(PermissionsJson)) return new Dictionary<string, bool>();
        return JsonSerializer.Deserialize<Dictionary<string, bool>>(PermissionsJson) ?? new Dictionary<string, bool>();
    }
}
