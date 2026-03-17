using Microsoft.AspNetCore.Mvc;
using Wms.Application.UseCases.Inventory;
using Wms.Domain.Repositories;

namespace Wms.ASP.Controllers.Api;

public class ApiLocationLayoutDto
{
    public string LocationCode { get; set; } = string.Empty;
    public string? OriginalLocationCode { get; set; }
    public int? MapX { get; set; }
    public int? MapY { get; set; }
    public int? MapW { get; set; }
    public int? MapH { get; set; }
    public string? MapType { get; set; }
}

/// <summary>
/// Headless API for interactive warehouse map.
/// </summary>
public class ApiWarehouseMapController : ApiControllerBase
{
    private readonly IGetStockUseCase _getStockUseCase;
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<ApiWarehouseMapController> _logger;

    public ApiWarehouseMapController(
        IGetStockUseCase getStockUseCase,
        IUnitOfWork unitOfWork,
        ILogger<ApiWarehouseMapController> logger)
    {
        _getStockUseCase = getStockUseCase;
        _unitOfWork = unitOfWork;
        _logger = logger;
    }

    /// <summary>
    /// GET /api/apiwarehousemap/search
    /// </summary>
    [HttpGet("search")]
    public async Task<IActionResult> Search(string? query)
    {
        try
        {
            var stockResult = await _getStockUseCase.GetAllStockAsync();
            if (stockResult.IsFailure)
                return Ok(new List<object>());

            var allStock = stockResult.Value;

            if (!string.IsNullOrWhiteSpace(query))
            {
                allStock = allStock.Where(s =>
                    s.ItemSku.Contains(query, StringComparison.OrdinalIgnoreCase) ||
                    s.ItemName.Contains(query, StringComparison.OrdinalIgnoreCase) ||
                    s.LocationCode.Contains(query, StringComparison.OrdinalIgnoreCase));
            }

            var locationCodes = allStock.Select(s => s.LocationCode).Distinct().ToList();
            var locations = new List<Wms.Domain.Entities.Location>();
            foreach (var code in locationCodes)
            {
                var loc = await _unitOfWork.Locations.GetByCodeAsync(code);
                if (loc != null) locations.Add(loc);
            }

            var results = allStock.Select(s => 
            {
                var loc = locations.FirstOrDefault(l => l.Code == s.LocationCode);
                var capacity = loc?.Capacity ?? 0;
                var occupied = s.AvailableQuantity + s.QuantityReserved;
                var occupancyRate = capacity > 0 ? ((decimal)occupied / capacity) * 100m : 0m;
                
                return new
                {
                    itemSku = s.ItemSku,
                    itemName = s.ItemName,
                    locationCode = s.LocationCode,
                    locationName = s.LocationName,
                    quantity = s.AvailableQuantity,
                    reserved = s.QuantityReserved,
                    stockId = s.Id,
                    capacity = capacity,
                    occupancy = occupied,
                    occupancyRate = Math.Round(occupancyRate, 1)
                };
            }).ToList();

            return Ok(results);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error searching warehouse map");
            return Fail(ex.Message);
        }
    }

    /// <summary>
    /// GET /api/apiwarehousemap/layout
    /// </summary>
    [HttpGet("layout")]
    public async Task<IActionResult> Layout()
    {
        try
        {
            var locations = await _unitOfWork.Locations.GetAllAsync();
            var layout = locations.Select(l => new
            {
                locationCode = l.Code,
                originalLocationCode = l.Code,
                locationName = l.Name,
                mapX = l.MapX,
                mapY = l.MapY,
                mapW = l.MapW,
                mapH = l.MapH,
                mapType = l.MapType,
                capacity = l.Capacity
            }).ToList();

            return Ok(layout);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting warehouse layout");
            return Fail(ex.Message);
        }
    }

    /// <summary>
    /// POST /api/apiwarehousemap/layout
    /// </summary>
    [HttpPost("layout")]
    public async Task<IActionResult> SaveLayout([FromBody] List<ApiLocationLayoutDto> layoutUpdates)
    {
        try
        {
            if (layoutUpdates == null || !layoutUpdates.Any())
                return Fail("No layout data provided", 400);

            foreach (var update in layoutUpdates)
            {
                var lookupCode = !string.IsNullOrEmpty(update.OriginalLocationCode) 
                    ? update.OriginalLocationCode 
                    : update.LocationCode;

                var location = await _unitOfWork.Locations.GetByCodeAsync(lookupCode);
                
                if (location != null)
                {
                    if (!string.IsNullOrEmpty(update.OriginalLocationCode) && 
                        update.OriginalLocationCode != update.LocationCode)
                    {
                        var existing = await _unitOfWork.Locations.GetByCodeAsync(update.LocationCode);
                        if (existing == null)
                        {
                            location.Rename(update.LocationCode);
                        }
                    }

                    location.SetMapLayout(
                        update.MapX, 
                        update.MapY, 
                        update.MapW, 
                        update.MapH, 
                        update.MapType ?? location.MapType);
                    
                    await _unitOfWork.Locations.UpdateAsync(location);
                }
                else
                {
                    var defaultWarehouse = (await _unitOfWork.Warehouses.GetAllAsync()).FirstOrDefault();
                    var warehouseId = defaultWarehouse?.Id ?? 1;

                    var newCode = !string.IsNullOrEmpty(update.LocationCode) ? update.LocationCode : lookupCode;
                    location = new Wms.Domain.Entities.Location(
                        newCode,
                        newCode,
                        warehouseId
                    );
                    
                    location.SetMapLayout(
                        update.MapX, 
                        update.MapY, 
                        update.MapW, 
                        update.MapH, 
                        update.MapType ?? "BIN"
                    );
                    
                    await _unitOfWork.Locations.AddAsync(location);
                }
            }

            await _unitOfWork.SaveChangesAsync();
            return Ok(new { success = true });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error saving warehouse layout");
            return Fail(ex.Message, 500);
        }
    }

    /// <summary>
    /// DELETE /api/apiwarehousemap/location/{code}
    /// </summary>
    [HttpDelete("location/{code}")]
    public async Task<IActionResult> DeleteLocation(string code)
    {
        try
        {
            var location = await _unitOfWork.Locations.GetByCodeAsync(code);
            if (location == null) return Fail("Location not found", 404);

            var stockResult = await _getStockUseCase.GetAllStockAsync();
            if (stockResult.IsSuccess && stockResult.Value.Any(s => s.LocationCode == code && (s.AvailableQuantity > 0 || s.QuantityReserved > 0)))
            {
                return Fail("Cannot delete location with existing stock.", 400);
            }

            await _unitOfWork.Locations.DeleteAsync(location);
            await _unitOfWork.SaveChangesAsync();
            return Ok(new { success = true });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting location {Code}", code);
            return Fail(ex.Message, 500);
        }
    }
}
