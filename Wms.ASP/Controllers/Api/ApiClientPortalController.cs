using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Wms.Infrastructure.Data;
using Wms.ASP.Services;

namespace Wms.ASP.Controllers.Api;

public class ApiClientPortalController : ApiControllerBase
{
    private readonly WmsDbContext _db;
    private readonly IJwtService _jwtService;
    private readonly ILogger<ApiClientPortalController> _logger;

    public ApiClientPortalController(WmsDbContext db, IJwtService jwtService, ILogger<ApiClientPortalController> logger)
    {
        _db = db;
        _jwtService = jwtService;
        _logger = logger;
    }

    private int? GetCustomerIdFromToken(string? authorization)
    {
        if (string.IsNullOrWhiteSpace(authorization) || !authorization.StartsWith("Bearer "))
            return null;

        var token = authorization["Bearer ".Length..].Trim();
        var principal = _jwtService.ValidateClientToken(token);
        if (principal == null) return null;

        var customerIdClaim = principal.FindFirst("customerId")?.Value;
        return int.TryParse(customerIdClaim, out var id) ? id : null;
    }

    /// <summary>
    /// GET /api/apiclientportal/orders
    /// Returns the client's own orders.
    /// </summary>
    [HttpGet("orders")]
    public async Task<IActionResult> GetOrders([FromHeader(Name = "Authorization")] string? authorization)
    {
        try
        {
            var customerId = GetCustomerIdFromToken(authorization);
            if (customerId == null) return Fail("Unauthorized.", 401);

            var orders = await _db.Orders
                .IgnoreQueryFilters()
                .Where(o => o.CustomerId == customerId.Value)
                .OrderByDescending(o => o.OrderDate)
                .Select(o => new
                {
                    o.Id,
                    o.OrderNumber,
                    Status = o.Status.ToString(),
                    o.OrderDate,
                    o.TotalAmount,
                    o.Notes,
                    LineCount = o.OrderLines.Count
                })
                .ToListAsync();

            return Ok(orders);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting client orders");
            return Fail(ex.Message, 500);
        }
    }

    /// <summary>
    /// GET /api/apiclientportal/profile
    /// Returns the client's profile with discount info.
    /// </summary>
    [HttpGet("profile")]
    public async Task<IActionResult> GetProfile([FromHeader(Name = "Authorization")] string? authorization)
    {
        try
        {
            var customerId = GetCustomerIdFromToken(authorization);
            if (customerId == null) return Fail("Unauthorized.", 401);

            var customer = await _db.Customers
                .IgnoreQueryFilters()
                .FirstOrDefaultAsync(c => c.Id == customerId.Value);

            if (customer == null)
                return Fail("Customer not found.", 404);

            // Get tenant discount info
            var tenant = await _db.Tenants
                .IgnoreQueryFilters()
                .FirstOrDefaultAsync(t => t.TenantId == customer.TenantId);

            var discountPercent = tenant?.GetDiscountForTier(customer.DiscountTier) ?? 0m;

            return Ok(new
            {
                customer.Id,
                customer.Name,
                customer.Email,
                customer.Phone,
                Tier = customer.DiscountTier.ToString(),
                DiscountPercent = discountPercent,
                customer.AddressLine1,
                customer.City,
                customer.State,
                customer.ZipCode,
                customer.Country
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting client profile");
            return Fail(ex.Message, 500);
        }
    }
}
