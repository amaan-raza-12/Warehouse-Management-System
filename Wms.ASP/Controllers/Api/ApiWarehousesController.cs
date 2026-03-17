using Microsoft.AspNetCore.Mvc;
using Wms.Domain.Repositories;
using Wms.Domain.Entities;

namespace Wms.ASP.Controllers.Api;

public class ApiCreateWarehouseDto
{
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Address { get; set; }
}

/// <summary>
/// Headless API for Warehouse selection.
/// </summary>
public class ApiWarehousesController : ApiControllerBase
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<ApiWarehousesController> _logger;

    public ApiWarehousesController(IUnitOfWork unitOfWork, ILogger<ApiWarehousesController> logger)
    {
        _unitOfWork = unitOfWork;
        _logger = logger;
    }

    /// <summary>
    /// GET /api/apiwarehouses
    /// Returns all warehouses for the current tenant.
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        try
        {
            var warehouses = await _unitOfWork.Warehouses.GetAllAsync();
            
            var dto = warehouses.Select(w => new
            {
                w.Id,
                w.Code,
                w.Name,
                w.Address
            });

            return Ok(dto);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching warehouses");
            return Fail(ex.Message, 500);
        }
    }

    /// <summary>
    /// POST /api/apiwarehouses
    /// Creates a new warehouse.
    /// </summary>
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] ApiCreateWarehouseDto model)
    {
        try
        {
            var warehouse = new Warehouse(model.Code, model.Name);
            if (!string.IsNullOrWhiteSpace(model.Address))
            {
                warehouse.UpdateDetails(model.Name, model.Address);
            }

            await _unitOfWork.Warehouses.AddAsync(warehouse);
            await _unitOfWork.SaveChangesAsync();

            return Ok(new
            {
                warehouse.Id,
                warehouse.Code,
                warehouse.Name,
                warehouse.Address
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating warehouse");
            return Fail(ex.Message, 500);
        }
    }
}
