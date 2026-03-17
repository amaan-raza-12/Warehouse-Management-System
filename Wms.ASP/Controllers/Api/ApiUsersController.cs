using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Wms.Infrastructure.Data;
using Wms.Domain.Entities;
using Wms.ASP.Authorization;

namespace Wms.ASP.Controllers.Api;

public class ApiUpdateProfileDto
{
    public string RoleLabel { get; set; } = string.Empty;
    public bool IsAdmin { get; set; }
    public Dictionary<string, bool> Permissions { get; set; } = new();
}

public class ApiUsersController : ApiControllerBase
{
    private readonly WmsDbContext _db;
    private readonly ILogger<ApiUsersController> _logger;

    public ApiUsersController(WmsDbContext db, ILogger<ApiUsersController> logger)
    {
        _db = db;
        _logger = logger;
    }

    /// <summary>
    /// Returns the profile for the currently authenticated user.
    /// Frontend must pass their Supabase UUID in the X-User-ID header.
    /// </summary>
    [HttpGet("me")]
    public async Task<IActionResult> GetMe([FromHeader(Name = "X-User-ID")] string? userId)
    {
        try
        {
            if (string.IsNullOrEmpty(userId) || !Guid.TryParse(userId, out var userGuid))
                return Fail("Missing or invalid X-User-ID header.", 400);

            var profile = await _db.Profiles.FirstOrDefaultAsync(p => p.UserId == userGuid);
            if (profile == null)
                return Fail("Profile not found for this user.", 404);

            return Ok(new ApiUserDto
            {
                Id = profile.Id,
                UserId = profile.UserId.ToString(),
                TenantId = profile.TenantId,
                StaffName = profile.StaffName,
                RoleLabel = profile.RoleLabel,
                IsAdmin = profile.IsAdmin,
                Permissions = profile.GetPermissions(),
                CreatedAt = profile.CreatedAt
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting current user profile");
            return Fail(ex.Message, 500);
        }
    }

    [HttpGet]
    [RequirePermission(Permissions.Users)]
    public async Task<IActionResult> GetAll()
    {
        try
        {
            var profiles = await _db.Set<Profile>().ToListAsync();
            var result = profiles.Select(p => new ApiUserDto
            {
                Id = p.Id,
                UserId = p.UserId.ToString(),
                StaffName = p.StaffName,
                RoleLabel = p.RoleLabel,
                IsAdmin = p.IsAdmin,
                Permissions = p.GetPermissions(),
                CreatedAt = p.CreatedAt
            });
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting users");
            return Fail(ex.Message, 500);
        }
    }

    [HttpPatch("{id}")]
    [RequirePermission(Permissions.Users)]
    public async Task<IActionResult> UpdateRole(int id, [FromBody] ApiUpdateProfileDto model)
    {
        try
        {
            var profile = await _db.Set<Profile>().FindAsync(id);
            if (profile == null)
                return Fail("User not found", 404);

            profile.UpdateRole(model.RoleLabel, model.IsAdmin);
            profile.SetPermissions(model.Permissions);
            await _db.SaveChangesAsync();

            return Ok(new UserResponse { Id = id, RoleLabel = model.RoleLabel, IsAdmin = model.IsAdmin });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating user {Id}", id);
            return Fail(ex.Message, 500);
        }
    }
}

public class ApiUserDto
{
    public int Id { get; set; }
    public string UserId { get; set; } = string.Empty;
    public Guid TenantId { get; set; }
    public string StaffName { get; set; } = string.Empty;
    public string RoleLabel { get; set; } = string.Empty;
    public bool IsAdmin { get; set; }
    public Dictionary<string, bool> Permissions { get; set; } = new();
    public DateTime CreatedAt { get; set; }
}
