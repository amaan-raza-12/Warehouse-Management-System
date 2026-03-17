using Microsoft.AspNetCore.Mvc;
using Wms.Application.UseCases.Inventory;
using Wms.Application.UseCases.Items;
using Wms.Application.UseCases.Reports;

namespace Wms.ASP.Controllers.Api;

/// <summary>
/// Headless API for the Next.js Dashboard "Bento Grid" cards.
/// Each endpoint returns KPI data that the frontend renders.
/// </summary>
public class ApiDashboardController : ApiControllerBase
{
    private readonly IGetItemsUseCase _getItemsUseCase;
    private readonly IGetStockUseCase _getStockUseCase;
    private readonly IMovementReportUseCase _movementReportUseCase;

    public ApiDashboardController(
        IGetStockUseCase getStockUseCase,
        IGetItemsUseCase getItemsUseCase,
        IMovementReportUseCase movementReportUseCase)
    {
        _getStockUseCase = getStockUseCase;
        _getItemsUseCase = getItemsUseCase;
        _movementReportUseCase = movementReportUseCase;
    }

    /// <summary>
    /// GET /api/apidashboard/kpis
    /// Returns all KPI data for the dashboard in a single call.
    /// </summary>
    [HttpGet("kpis")]
    public async Task<IActionResult> GetKpis()
    {
        var kpis = new DashboardKpiDto();

        // Items KPI
        var itemsResult = await _getItemsUseCase.ExecuteAsync();
        if (itemsResult.IsSuccess)
        {
            var items = itemsResult.Value.ToList();
            kpis.TotalItems = items.Count;
            kpis.ActiveItems = items.Count(i => i.IsActive);
        }

        // Stock Summary KPI
        var stockSummaryResult = await _getStockUseCase.GetStockSummaryAsync();
        if (stockSummaryResult.IsSuccess)
        {
            var summary = stockSummaryResult.Value.ToList();
            kpis.TotalSKUs = summary.Count;
            kpis.TotalStockValue = summary.Sum(s => s.TotalQuantity);
        }

        // Stock Locations & Low Stock KPI
        var allStockResult = await _getStockUseCase.GetAllStockAsync();
        if (allStockResult.IsSuccess)
        {
            kpis.StockLocations = allStockResult.Value.Select(s => s.LocationId).Distinct().Count();
            kpis.LowStockAlerts = allStockResult.Value
                .Where(s => s.AvailableQuantity < 10)
                .OrderBy(s => s.AvailableQuantity)
                .Take(10)
                .Select(s => new LowStockAlertDto
                {
                    ItemSku = s.ItemSku,
                    ItemName = s.ItemName,
                    LocationCode = s.LocationCode,
                    AvailableQuantity = s.AvailableQuantity
                })
                .ToList();
        }

        // Recent Movements KPI
        var request = new MovementReportRequest(
            DateTime.UtcNow.AddDays(-7),
            DateTime.UtcNow
        );
        var movementsResult = await _movementReportUseCase.ExecuteAsync(request);
        if (movementsResult.IsSuccess)
        {
            kpis.RecentMovementsCount = movementsResult.Value.Count();
        }

        kpis.LastRefreshUtc = DateTime.UtcNow;

        return Ok(kpis);
    }
}

// ── DTOs ──────────────────────────────────────────────────────────────
public class DashboardKpiDto
{
    public int TotalItems { get; set; }
    public int ActiveItems { get; set; }
    public int TotalSKUs { get; set; }
    public decimal TotalStockValue { get; set; }
    public int StockLocations { get; set; }
    public int RecentMovementsCount { get; set; }
    public List<LowStockAlertDto> LowStockAlerts { get; set; } = new();
    public DateTime LastRefreshUtc { get; set; }
}

public class LowStockAlertDto
{
    public string ItemSku { get; set; } = string.Empty;
    public string ItemName { get; set; } = string.Empty;
    public string LocationCode { get; set; } = string.Empty;
    public decimal AvailableQuantity { get; set; }
}
