using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Wms.Infrastructure.Data;
using Wms.ASP.Services;

namespace Wms.ASP.Controllers.Api;

public class ClientLoginRequest
{
    public string Email { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
}

public class ApiClientAuthController : ApiControllerBase
{
    private readonly WmsDbContext _db;
    private readonly IJwtService _jwtService;
    private readonly ILogger<ApiClientAuthController> _logger;

    public ApiClientAuthController(WmsDbContext db, IJwtService jwtService, ILogger<ApiClientAuthController> logger)
    {
        _db = db;
        _jwtService = jwtService;
        _logger = logger;
    }

    /// <summary>
    /// POST /api/apiclientauth/login
    /// Client login — validates email + password, returns JWT.
    /// </summary>
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] ClientLoginRequest model)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(model.Email) || string.IsNullOrWhiteSpace(model.Password))
                return Fail("Email and password are required.", 400);

            var emailLower = model.Email.Trim().ToLower();

            // Find customer with portal enabled (ignore tenant filter — client doesn't know tenant)
            var customer = await _db.Customers
                .IgnoreQueryFilters()
                .FirstOrDefaultAsync(c => c.Email != null && c.Email.ToLower() == emailLower && c.IsPortalEnabled);

            if (customer == null)
            {
                return Fail("Invalid email or password.", 401);
            }

            if (string.IsNullOrEmpty(customer.PasswordHash))
            {
                return Fail("Portal access has not been configured. Please contact the warehouse owner.", 401);
            }

            // Verify password
            if (!BCrypt.Net.BCrypt.Verify(model.Password, customer.PasswordHash))
            {
                return Fail("Invalid email or password.", 401);
            }

            // Generate JWT
            var token = _jwtService.GenerateClientToken(
                customer.Id,
                customer.Email!,
                customer.TenantId,
                customer.DiscountTier.ToString()
            );

            _logger.LogInformation("Client login successful for {Email}", model.Email);

            return Ok(new
            {
                Token = token,
                Customer = new
                {
                    customer.Id,
                    customer.Name,
                    customer.Email,
                    Tier = customer.DiscountTier.ToString()
                }
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error in client login for {Email}", model.Email);
            return Fail(ex.Message, 500);
        }
    }

    /// <summary>
    /// GET /api/apiclientauth/me
    /// Returns client profile from JWT token.
    /// </summary>
    [HttpGet("me")]
    public async Task<IActionResult> GetMe([FromHeader(Name = "Authorization")] string? authorization)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(authorization) || !authorization.StartsWith("Bearer "))
                return Fail("Unauthorized.", 401);

            var token = authorization["Bearer ".Length..].Trim();
            var principal = _jwtService.ValidateClientToken(token);

            if (principal == null)
                return Fail("Invalid or expired token.", 401);

            var customerIdClaim = principal.FindFirst("customerId")?.Value;
            if (!int.TryParse(customerIdClaim, out var customerId))
                return Fail("Invalid token.", 401);

            var customer = await _db.Customers
                .IgnoreQueryFilters()
                .FirstOrDefaultAsync(c => c.Id == customerId && c.IsPortalEnabled);

            if (customer == null)
                return Fail("Customer not found or portal access revoked.", 401);

            return Ok(new
            {
                customer.Id,
                customer.Name,
                customer.Email,
                customer.Phone,
                Tier = customer.DiscountTier.ToString(),
                customer.AddressLine1,
                customer.City,
                customer.State,
                customer.ZipCode,
                customer.Country
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error in GetMe");
            return Fail(ex.Message, 500);
        }
    }

    /// <summary>
    /// GET /api/apiclientauth/validate-email?email=...
    /// Checks if an email belongs to a portal-enabled client.
    /// </summary>
    [HttpGet("validate-email")]
    public async Task<IActionResult> ValidateClientEmail([FromQuery] string email)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(email))
                return Ok(new { Authorized = false });

            var emailLower = email.Trim().ToLower();

            var exists = await _db.Customers
                .IgnoreQueryFilters()
                .AnyAsync(c => c.Email != null && c.Email.ToLower() == emailLower && c.IsPortalEnabled);

            return Ok(new { Authorized = exists });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error in ValidateClientEmail");
            return Fail(ex.Message, 500);
        }
    }
}
