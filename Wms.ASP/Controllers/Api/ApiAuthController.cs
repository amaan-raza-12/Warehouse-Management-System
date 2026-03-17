using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Wms.Infrastructure.Data;
using Wms.Domain.Entities;
using System.Text.Json;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Wms.Application.Common.Interfaces;

namespace Wms.ASP.Controllers.Api;

public class SetupOwnerDto
{
    public string StaffName { get; set; } = string.Empty;
    public string UserId { get; set; } = string.Empty; // Supabase UUID
    public string Email { get; set; } = string.Empty;
}

public class AcceptInvitationDto
{
    public string Email { get; set; } = string.Empty;
    public string TempPassword { get; set; } = string.Empty;
    public string UserId { get; set; } = string.Empty; // Supabase UUID assigned after signUp
}

public class ApiAuthController : ApiControllerBase
{
    private readonly WmsDbContext _db;
    private readonly ILogger<ApiAuthController> _logger;

    public ApiAuthController(WmsDbContext db, ILogger<ApiAuthController> logger)
    {
        _db = db;
        _logger = logger;
    }

    /// <summary>
    /// One-time Owner Setup. Creates the very first Admin profile.
    /// Only works if NO profiles exist yet for this tenant.
    /// </summary>
    [HttpPost("setup-owner")]
    public async Task<IActionResult> SetupOwner([FromBody] SetupOwnerDto model)
    {
        try
        {
            if (!Guid.TryParse(model.UserId, out var userId))
                return Fail("Invalid UserId format.", 400);

            // Prevent re-setup: if any profile exists, this endpoint is locked
            var hasProfiles = await _db.Profiles.AnyAsync();
            if (hasProfiles)
                return Fail("Owner is already set up for this tenant.", 409);

            if (string.IsNullOrWhiteSpace(model.StaffName) || string.IsNullOrWhiteSpace(model.Email))
                return Fail("StaffName and Email are required.", 400);

            // All permissions enabled for admin
            var allPerms = new Dictionary<string, bool>
            {
                ["dashboard"] = true, ["receiving"] = true, ["picking"] = true,
                ["orders"] = true, ["inventory"] = true, ["map"] = true,
                ["items"] = true, ["customers"] = true, ["users"] = true, ["settings"] = true
            };

            // Ensure Tenant exists
            var tenantId = _db.GetService<ITenantProvider>()?.GetTenantId() ?? Guid.NewGuid();
            var existingTenant = await _db.Tenants.IgnoreQueryFilters().FirstOrDefaultAsync(t => t.TenantId == tenantId);
            if (existingTenant == null)
            {
                var newTenant = new Tenant("My Organization", TenantTier.Diamond, userId)
                {
                    TenantId = tenantId
                };
                _db.Tenants.Add(newTenant);
            }

            var profile = new Profile(userId, model.Email, model.StaffName, "Owner", isAdmin: true, allPerms);
            // Assign profile explicitly to the tenant if context is missing it
            profile.TenantId = tenantId;
            
            _db.Profiles.Add(profile);
            await _db.SaveChangesAsync();

            _logger.LogInformation("Owner setup completed for {Email}", model.Email);

            return Ok(new
            {
                Id = profile.Id,
                StaffName = profile.StaffName,
                RoleLabel = profile.RoleLabel,
                IsAdmin = profile.IsAdmin,
                Permissions = profile.GetPermissions()
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error in SetupOwner");
            return Fail("An error occurred during setup.", 500);
        }
    }

    /// <summary>
    /// Worker/User first-login flow.
    /// Validates the temporary password against the pending invitation.
    /// Creates a Profile for the worker after Supabase signup.
    /// </summary>
    [HttpPost("accept-invitation")]
    public async Task<IActionResult> AcceptInvitation([FromBody] AcceptInvitationDto model)
    {
        try
        {
            if (!Guid.TryParse(model.UserId, out var userId))
                return Fail("Invalid UserId format.", 400);

            // Find a pending invitation matching email + temp password
            var invitation = await _db.Set<Invitation>()
                .FirstOrDefaultAsync(i =>
                    i.Email == model.Email &&
                    i.TempPassword == model.TempPassword &&
                    i.Status == InvitationStatus.Pending);

            if (invitation == null)
                return Fail("Invalid email or temporary password. Please contact your warehouse owner.", 401);

            // Parse role settings from the invitation
            RoleSettingsDto? roleSettings = null;
            if (!string.IsNullOrEmpty(invitation.RoleSettingsJson))
            {
                try
                {
                    roleSettings = JsonSerializer.Deserialize<RoleSettingsDto>(
                        invitation.RoleSettingsJson,
                        AppJsonSerializerContext.Default.RoleSettingsDto);
                }
                catch (JsonException ex)
                {
                    _logger.LogWarning(ex, "Could not parse RoleSettingsJson for invitation {Id}", invitation.Id);
                }
            }

            // Check if a profile already exists for this user
            var existingProfile = await _db.Profiles
                .FirstOrDefaultAsync(p => p.UserId == userId);

            if (existingProfile != null)
            {
                // Profile already exists — just mark invitation accepted and return
                invitation.MarkAccepted();
                await _db.SaveChangesAsync();
                return Ok(new
                {
                    IsNewUser = false,
                    StaffName = existingProfile.StaffName,
                    RoleLabel = existingProfile.RoleLabel,
                    IsAdmin = existingProfile.IsAdmin,
                    Permissions = existingProfile.GetPermissions()
                });
            }

            // Create the profile from invitation settings
            var permissions = roleSettings?.Permissions ?? new Dictionary<string, bool>
            {
                ["dashboard"] = true
            };

            var profile = new Profile(
                userId,
                model.Email,
                invitation.StaffName,
                roleSettings?.RoleLabel ?? "Staff",
                roleSettings?.IsAdmin ?? false,
                permissions
            );

            _db.Profiles.Add(profile);
            invitation.MarkAccepted();
            await _db.SaveChangesAsync();

            _logger.LogInformation("Invitation accepted and profile created for {Email}", model.Email);

            return Ok(new
            {
                IsNewUser = true,
                StaffName = profile.StaffName,
                RoleLabel = profile.RoleLabel,
                IsAdmin = profile.IsAdmin,
                Permissions = profile.GetPermissions()
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error in AcceptInvitation for {Email}", model.Email);
            return Fail(ex.Message, 500);
        }
    }

    /// <summary>
    /// Validates whether an email belongs to a registered user or invited member.
    /// Used by forgot-password to gate password resets.
    /// </summary>
    [HttpGet("validate-reset-email")]
    public async Task<IActionResult> ValidateResetEmail([FromQuery] string email)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(email))
                return Ok(new { Authorized = false });

            var emailLower = email.Trim().ToLower();

            // Check Profiles (owners + accepted workers)
            var profileExists = await _db.Profiles
                .IgnoreQueryFilters()
                .AnyAsync(p => p.Email.ToLower() == emailLower);

            if (profileExists)
                return Ok(new { Authorized = true });

            // Fallback: check Invitations (pending workers)
            var invitationExists = await _db.Invitations
                .IgnoreQueryFilters()
                .AnyAsync(i => i.Email.ToLower() == emailLower);

            return Ok(new { Authorized = invitationExists });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error in ValidateResetEmail");
            return Fail(ex.Message, 500);
        }
    }

    /// <summary>
    /// Checks if an owner has been set up for this tenant.
    /// Used by the frontend to know whether to show the Owner Setup page.
    /// </summary>
    [HttpGet("status")]
    public async Task<IActionResult> GetAuthStatus()
    {
        try
        {
            var hasOwner = await _db.Profiles.AnyAsync(p => p.IsAdmin);
            return Ok(new { IsSetup = hasOwner });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error in GetAuthStatus");
            return Fail(ex.Message, 500);
        }
    }
}
