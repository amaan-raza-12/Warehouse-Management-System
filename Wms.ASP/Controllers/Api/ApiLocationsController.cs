using Microsoft.AspNetCore.Mvc;
using Wms.Application.UseCases.Locations;
using Wms.Application.DTOs;
using Wms.Application.UseCases.Inventory;
using Wms.Domain.Repositories;
using CreateLocDto = Wms.Application.UseCases.Locations.CreateLocationDto;

namespace Wms.ASP.Controllers.Api;

public class ApiCreateLocationDto
{
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public int WarehouseId { get; set; }
    public bool IsPickable { get; set; }
    public bool IsReceivable { get; set; }
    public int Capacity { get; set; }
}

public class ApiUpdateLocationDto
{
    public string? Name { get; set; }
    public int? Capacity { get; set; }
    public bool? IsPickable { get; set; }
    public bool? IsReceivable { get; set; }
}

public class ApiLocationsController : ApiControllerBase
{
    private const string CurrentUserId = "API_USER";
    private readonly IGetLocationsUseCase _getLocationsUseCase;
    private readonly ICreateLocationUseCase _createLocationUseCase;
    private readonly IGetStockUseCase _getStockUseCase;
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<ApiLocationsController> _logger;

    public ApiLocationsController(
        IGetLocationsUseCase getLocationsUseCase,
        ICreateLocationUseCase createLocationUseCase,
        IGetStockUseCase getStockUseCase,
        IUnitOfWork unitOfWork,
        ILogger<ApiLocationsController> logger)
    {
        _getLocationsUseCase = getLocationsUseCase;
        _createLocationUseCase = createLocationUseCase;
        _getStockUseCase = getStockUseCase;
        _unitOfWork = unitOfWork;
        _logger = logger;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        try
        {
            var result = await _getLocationsUseCase.ExecuteAsync();
            if (result.IsFailure)
                return Fail(result.Error);

            return Ok(result.Value);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting locations");
            return Fail(ex.Message, 500);
        }
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] ApiCreateLocationDto model)
    {
        try
        {
            var request = new CreateLocDto(
                model.Code,
                model.Name,
                model.WarehouseId,
                null,
                model.IsPickable,
                model.IsReceivable,
                model.Capacity
            );

            var result = await _createLocationUseCase.ExecuteAsync(request, CurrentUserId);

            if (result.IsFailure)
                return Fail(result.Error, 400);

            return Ok(result.Value);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating location");
            return Fail(ex.Message, 500);
        }
    }

    /// <summary>
    /// PUT /api/apilocations/{code}
    /// Update location metadata (name, capacity, flags).
    /// </summary>
    [HttpPut("{code}")]
    public async Task<IActionResult> Update(string code, [FromBody] ApiUpdateLocationDto model)
    {
        try
        {
            var location = await _unitOfWork.Locations.GetByCodeAsync(code);
            if (location == null)
                return Fail($"Section '{code}' not found.", 404);

            if (model.Name != null) location.UpdateDetails(model.Name);
            if (model.Capacity.HasValue) location.SetCapacity(model.Capacity.Value);
            if (model.IsPickable.HasValue) location.SetPickable(model.IsPickable.Value);
            if (model.IsReceivable.HasValue) location.SetReceivable(model.IsReceivable.Value);

            await _unitOfWork.SaveChangesAsync();

            return Ok(new { code = location.Code, name = location.Name, capacity = location.Capacity }, "Section updated successfully.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating location {Code}", code);
            return Fail(ex.Message, 500);
        }
    }

    /// <summary>
    /// DELETE /api/apilocations/{code}
    /// Delete a location (only if no stock exists).
    /// </summary>
    [HttpDelete("{code}")]
    public async Task<IActionResult> Delete(string code)
    {
        try
        {
            var location = await _unitOfWork.Locations.GetByCodeAsync(code);
            if (location == null)
                return Fail($"Section '{code}' not found.", 404);

            // Safety check: prevent deleting locations with active stock
            var stockResult = await _getStockUseCase.GetAllStockAsync();
            if (stockResult.IsSuccess)
            {
                var existingStock = stockResult.Value
                    .Where(s => s.LocationCode == code && s.AvailableQuantity > 0)
                    .Any();
                
                if (existingStock)
                    return Fail($"Cannot delete section '{code}' — it still contains active stock. Move or adjust the stock first.", 400);
            }

            await _unitOfWork.Locations.DeleteAsync(location);
            await _unitOfWork.SaveChangesAsync();

            return Ok(new { deleted = code }, $"Section '{code}' deleted successfully.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting location {Code}", code);
            return Fail(ex.Message, 500);
        }
    }
}
