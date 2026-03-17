using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Wms.Infrastructure.Data;
using Wms.Domain.Entities;
using System.Text.Json;
using Wms.ASP.Authorization;

namespace Wms.ASP.Controllers.Api;

public class ApiCreateInvitationDto
{
    public string StaffName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string RoleLabel { get; set; } = "Staff";
    public bool IsAdmin { get; set; } = false;
    public Dictionary<string, bool> Permissions { get; set; } = new();
}

[RequirePermission(Permissions.Users)]
public class ApiInvitationsController : ApiControllerBase
{
    private readonly WmsDbContext _db;
    private readonly ILogger<ApiInvitationsController> _logger;

    public ApiInvitationsController(WmsDbContext db, ILogger<ApiInvitationsController> logger)
    {
        _db = db;
        _logger = logger;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        try
        {
            var invitations = await _db.Set<Invitation>().ToListAsync();
            var result = invitations.Select(i => new ApiInvitationDto
            {
                Id = i.Id,
                StaffName = i.StaffName,
                Email = i.Email,
                Status = i.Status.ToString(),
                TempPassword = i.TempPassword,
                CreatedAt = i.CreatedAt
            });
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting invitations");
            return Fail(ex.Message, 500);
        }
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] ApiCreateInvitationDto model)
    {
        try
        {
            // Check for existing pending invitation — prevents duplicate invites
            var existing = await _db.Set<Invitation>()
                .FirstOrDefaultAsync(i => i.Email == model.Email && i.Status == InvitationStatus.Pending);
            
            if (existing != null)
                return Fail("A pending invitation already exists for this email address.", 409);

            var roleSettings = JsonSerializer.Serialize(new RoleSettingsDto
            {
                RoleLabel = model.RoleLabel,
                IsAdmin = model.IsAdmin,
                Permissions = model.Permissions
            }, AppJsonSerializerContext.Default.RoleSettingsDto);

            var invitation = new Invitation(model.StaffName, model.Email, roleSettings);
            _db.Set<Invitation>().Add(invitation);
            await _db.SaveChangesAsync();

            return Ok(new ApiInvitationDto
            {
                Id = invitation.Id,
                StaffName = invitation.StaffName,
                Email = invitation.Email,
                TempPassword = invitation.TempPassword,
                Status = invitation.Status.ToString(),
                CreatedAt = invitation.CreatedAt
            });
        }
        catch (InvalidOperationException ex)
        {
            _logger.LogWarning(ex, "Duplicate invitation attempt for {Email}", model.Email);
            return Fail(ex.Message, 409);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating invitation");
            return Fail(ex.Message, 500);
        }
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        try
        {
            var invitation = await _db.Set<Invitation>().FindAsync(id);
            if (invitation == null)
                return Fail("Invitation not found", 404);

            invitation.MarkExpired();
            await _db.SaveChangesAsync();
            return Ok(new InvitationResponse { Id = id, Status = "Expired" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error cancelling invitation {Id}", id);
            return Fail(ex.Message, 500);
        }
    }
}

public class ApiInvitationDto
{
    public int Id { get; set; }
    public string StaffName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string? TempPassword { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class RoleSettingsDto
{
    [System.Text.Json.Serialization.JsonPropertyName("roleLabel")]
    public string RoleLabel { get; set; } = string.Empty;
    
    [System.Text.Json.Serialization.JsonPropertyName("isAdmin")]
    public bool IsAdmin { get; set; }
    
    [System.Text.Json.Serialization.JsonPropertyName("permissions")]
    public Dictionary<string, bool> Permissions { get; set; } = new();
}
