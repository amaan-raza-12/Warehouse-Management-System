using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Wms.Application.Common.Interfaces;
using Wms.Domain.Entities;
using Wms.Infrastructure.Data;
using Wms.ASP.Authorization;

namespace Wms.ASP.Controllers.Api;

[ApiController]
[Route("api/[controller]")]
public class ApiAnalyticsController : ApiControllerBase
{
    private readonly WmsDbContext _db;
    private readonly ITenantProvider _tenantProvider;
    private readonly ILogger<ApiAnalyticsController> _logger;

    public ApiAnalyticsController(WmsDbContext db, ITenantProvider tenantProvider, ILogger<ApiAnalyticsController> logger)
    {
        _db = db;
        _tenantProvider = tenantProvider;
        _logger = logger;
    }

    [HttpGet("dashboard")]
    [RequireTier(TenantTier.Gold)]
    public async Task<IActionResult> GetDashboardMetrics()
    {
        try
        {
            var tenantId = _tenantProvider.GetTenantId();
            
            // For IST / Tenant Timezone, we'll use UTC Now and abstract the local day requirement.
            // A more robust system would use NodaTime or Tenant Timezone settings. 
            // For this revision, we approximate "Today" as the last 24 hours or calendar day UTC.
            var today = DateTime.UtcNow.Date;

            // 1. Today's Metrics
            var todaysOrdersQuery = _db.Set<Order>()
                .Include(o => o.OrderLines)
                .Where(o => o.TenantId == tenantId && o.CreatedAt >= today);

            var ordersToday = await todaysOrdersQuery.CountAsync();
            
            var revenueToday = await todaysOrdersQuery.SumAsync(o => o.TotalAmount);
            
            // Note: EF Core translation might struggle with nested sums in some versions, 
            // so we'll fetch items or use SelectMany if needed.
            var itemsSoldToday = await _db.Set<OrderLine>()
                .Where(oi => oi.Order.TenantId == tenantId && oi.Order.CreatedAt >= today)
                .SumAsync(oi => oi.Quantity);

            // 2. 30-Day Activity Graph
            var thirtyDaysAgo = today.AddDays(-30);
            
            var recentOrders = await _db.Set<Order>()
                .Where(o => o.TenantId == tenantId && o.CreatedAt >= thirtyDaysAgo)
                .Select(o => new { o.CreatedAt, o.TotalAmount })
                .ToListAsync();

            // Group in memory to avoid EF Core SQLite grouping limitations
            var activityGraph = recentOrders
                .GroupBy(o => o.CreatedAt.Date)
                .OrderBy(g => g.Key)
                .Select(g => new SalesActivityDto
                {
                    Date = g.Key.ToString("MMM dd"),
                    OrderCount = g.Count(),
                    Revenue = g.Sum(o => o.TotalAmount)
                })
                .ToList();

            var result = new DashboardAnalyticsDto
            {
                OrdersToday = ordersToday,
                RevenueToday = revenueToday,
                ItemsSoldToday = itemsSoldToday,
                ActivityGraph = activityGraph
            };

            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to load dashboard analytics");
            return Fail("Failed to load analytics data", 500);
        }
    }
}

public class DashboardAnalyticsDto
{
    public int OrdersToday { get; set; }
    public decimal RevenueToday { get; set; }
    public decimal ItemsSoldToday { get; set; }
    public List<SalesActivityDto> ActivityGraph { get; set; } = new();
}

public class SalesActivityDto
{
    public string Date { get; set; } = string.Empty;
    public int OrderCount { get; set; }
    public decimal Revenue { get; set; }
}
