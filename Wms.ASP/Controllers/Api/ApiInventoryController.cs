using Microsoft.AspNetCore.Mvc;
using Wms.Application.UseCases.Inventory;
using Wms.ASP.Authorization;

namespace Wms.ASP.Controllers.Api;

/// <summary>
/// Headless API for stock/inventory queries.
/// </summary>
public class ApiInventoryController : ApiControllerBase
{
    private readonly IGetStockUseCase _getStockUseCase;
    private readonly IStockAdjustmentUseCase _stockAdjustmentUseCase;

    public ApiInventoryController(
        IGetStockUseCase getStockUseCase,
        IStockAdjustmentUseCase stockAdjustmentUseCase)
    {
        _getStockUseCase = getStockUseCase;
        _stockAdjustmentUseCase = stockAdjustmentUseCase;
    }

    /// <summary>
    /// GET /api/apiinventory
    /// Returns all stock records for the current tenant.
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? search)
    {
        var result = await _getStockUseCase.GetAllStockAsync();
        if (result.IsFailure)
            return Fail(result.Error);

        var stockItems = result.Value.Where(s => s.AvailableQuantity > 0);

        if (!string.IsNullOrWhiteSpace(search))
        {
            stockItems = stockItems.Where(s =>
                s.ItemSku.Contains(search, StringComparison.OrdinalIgnoreCase) ||
                s.ItemName.Contains(search, StringComparison.OrdinalIgnoreCase) ||
                s.LocationCode.Contains(search, StringComparison.OrdinalIgnoreCase));
        }

        var dto = stockItems.Select(s => new ApiStockDto
        {
            ItemSku = s.ItemSku,
            ItemName = s.ItemName,
            LocationCode = s.LocationCode,
            AvailableQuantity = s.AvailableQuantity,
            QuantityReserved = s.QuantityReserved,
            LocationId = s.LocationId
        });

        return Ok(dto);
    }

    /// <summary>
    /// GET /api/apiinventory/summary
    /// Returns stock summary grouped by item SKU.
    /// </summary>
    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary()
    {
        var result = await _getStockUseCase.GetStockSummaryAsync();
        if (result.IsFailure)
            return Fail(result.Error);

        return Ok(result.Value.OrderBy(s => s.ItemSku));
    }

    /// <summary>
    /// POST /api/apiinventory/adjust
    /// Adjusts stock quantity (admin only).
    /// </summary>
    [HttpPost("adjust")]
    [RequirePermission(Permissions.Inventory)]
    public async Task<IActionResult> Adjust([FromBody] StockAdjustmentApiRequest request)
    {
        if (!ModelState.IsValid)
            return Fail("Invalid adjustment data.");

        var dto = new StockAdjustmentDto(
            request.ItemSku,
            request.LocationCode,
            request.NewQuantity,
            request.Reason);

        // TODO: Replace with actual authenticated user ID from JWT
        var result = await _stockAdjustmentUseCase.ExecuteAsync(dto, "API_USER");

        if (result.IsFailure)
            return Fail(result.Error);

        return Ok(new MovementResponse { MovementId = result.Value.MovementId }, "Stock adjusted successfully.");
    }
}

// ── DTOs (prefixed with "Api" to avoid conflict with Application DTOs) ──
public class ApiStockDto
{
    public string ItemSku { get; set; } = string.Empty;
    public string ItemName { get; set; } = string.Empty;
    public string LocationCode { get; set; } = string.Empty;
    public decimal AvailableQuantity { get; set; }
    public decimal QuantityReserved { get; set; }
    public int LocationId { get; set; }
}

public class StockAdjustmentApiRequest
{
    public string ItemSku { get; set; } = string.Empty;
    public string LocationCode { get; set; } = string.Empty;
    public decimal NewQuantity { get; set; }
    public string Reason { get; set; } = string.Empty;
}
