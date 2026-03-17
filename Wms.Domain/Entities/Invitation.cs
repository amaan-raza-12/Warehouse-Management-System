namespace Wms.Domain.Entities;

public enum InvitationStatus
{
    Pending,
    Accepted,
    Expired
}

public class Invitation : Common.Entity
{
    public string StaffName { get; private set; }
    public string Email { get; private set; }
    public string TempPassword { get; private set; } // Default: "password"
    public InvitationStatus Status { get; private set; }
    public string RoleSettingsJson { get; private set; } // Contains is_admin and permissions

    private Invitation() { } // EF Core

    public Invitation(string staffName, string email, string roleSettingsJson)
    {
        StaffName = staffName;
        Email = email;
        TempPassword = "password"; // Universal onboarding password
        Status = InvitationStatus.Pending;
        RoleSettingsJson = roleSettingsJson;
    }

    public void MarkAccepted()
    {
        if (Status != InvitationStatus.Pending) return;
        Status = InvitationStatus.Accepted;
        SetUpdatedAt();
    }
    
    public void MarkExpired()
    {
        if (Status != InvitationStatus.Pending) return;
        Status = InvitationStatus.Expired;
        SetUpdatedAt();
    }
}
