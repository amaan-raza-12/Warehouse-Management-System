using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Wms.Infrastructure.Data;
using Wms.Domain.Entities;
using Wms.Application.Services;
using System.Text;

namespace Wms.ASP.Controllers.Api;

public class ApiReportsController : ApiControllerBase
{
    private readonly WmsDbContext _db;
    private readonly IPdfService _pdfService;
    private readonly ILogger<ApiReportsController> _logger;

    public ApiReportsController(WmsDbContext db, IPdfService pdfService, ILogger<ApiReportsController> logger)
    {
        _db = db;
        _pdfService = pdfService;
        _logger = logger;
    }

    [HttpGet("inventory/export")]
    public async Task<IActionResult> ExportInventory()
    {
        try
        {
            var stocks = await _db.Set<Stock>()
                .Include(s => s.Item)
                .Include(s => s.Location)
                .ToListAsync();

            var csv = new StringBuilder();
            csv.AppendLine("SKU,Item Name,Location,Quantity,Unit");
            foreach (var s in stocks)
            {
                var sku = s.Item?.Sku ?? "N/A";
                var name = s.Item?.Name ?? "N/A";
                var loc = s.Location?.Code ?? "N/A";
                csv.AppendLine($"\"{sku}\",\"{name}\",\"{loc}\",{s.QuantityAvailable},\"{s.Item?.UnitOfMeasure ?? "unit"}\"");
            }

            var bytes = Encoding.UTF8.GetBytes(csv.ToString());
            return File(bytes, "text/csv", $"inventory-export-{DateTime.UtcNow:yyyy-MM-dd}.csv");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error exporting inventory");
            return Fail(ex.Message, 500);
        }
    }

    [HttpGet("orders/summary")]
    public async Task<IActionResult> OrdersSummary()
    {
        try
        {
            var orders = await _db.Set<Order>().ToListAsync();
            var summary = new
            {
                Total = orders.Count,
                ByStatus = orders
                    .GroupBy(o => o.Status.ToString())
                    .Select(g => new { Status = g.Key, Count = g.Count() })
                    .ToList(),
                ThisMonth = orders.Count(o => o.CreatedAt.Month == DateTime.UtcNow.Month)
            };
            return Ok(summary);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting order summary");
            return Fail(ex.Message, 500);
        }
    }

    [HttpGet("orders/export")]
    public async Task<IActionResult> ExportOrders()
    {
        try
        {
            var orders = await _db.Set<Order>()
                .Include(o => o.Customer)
                .ToListAsync();

            var csv = new StringBuilder();
            csv.AppendLine("Order ID,Order Number,Customer,Status,Created At");
            foreach (var o in orders)
            {
                var customer = o.Customer?.Name ?? "N/A";
                csv.AppendLine($"{o.Id},\"{o.OrderNumber}\",\"{customer}\",{o.Status},{o.CreatedAt:yyyy-MM-dd}");
            }

            var bytes = Encoding.UTF8.GetBytes(csv.ToString());
            return File(bytes, "text/csv", $"orders-export-{DateTime.UtcNow:yyyy-MM-dd}.csv");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error exporting orders");
            return Fail(ex.Message, 500);
        }
    }

    // ── PDF Label Endpoints ─────────────────────────────────────────

    [HttpGet("location-label")]
    public IActionResult LocationLabel(
        [FromQuery] string locationCode,
        [FromQuery] string? locationName,
        [FromQuery] string? warehouseCode)
    {
        try
        {
            var pdf = _pdfService.GenerateLocationLabel(
                locationCode,
                locationName ?? locationCode,
                warehouseCode ?? "WH-01");

            return File(pdf, "application/pdf", $"label_{locationCode}.pdf");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error generating location label for {Code}", locationCode);
            return Fail(ex.Message, 500);
        }
    }

    [HttpGet("item-label")]
    public IActionResult ItemLabel(
        [FromQuery] string sku,
        [FromQuery] string? itemName,
        [FromQuery] string? uom)
    {
        try
        {
            var pdf = _pdfService.GenerateItemLabel(
                sku,
                itemName ?? sku,
                uom ?? "EA");

            return File(pdf, "application/pdf", $"label_{sku}.pdf");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error generating item label for {Sku}", sku);
            return Fail(ex.Message, 500);
        }
    }

    [HttpPost("picking-list")]
    public IActionResult PickingList([FromBody] PickingListRequest request)
    {
        try
        {
            var lines = request.Lines.Select(l =>
                new PickingListLine(l.ItemSku, l.ItemName, l.LocationCode, l.Quantity));

            var pdf = _pdfService.GeneratePickingList(request.OrderNumber, lines);

            return File(pdf, "application/pdf", $"picklist_{request.OrderNumber}.pdf");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error generating picking list for {Order}", request.OrderNumber);
            return Fail(ex.Message, 500);
        }
    }
}

public class PickingListRequest
{
    public string OrderNumber { get; set; } = string.Empty;
    public List<PickingListLineDto> Lines { get; set; } = new();
}

public class PickingListLineDto
{
    public string ItemSku { get; set; } = string.Empty;
    public string ItemName { get; set; } = string.Empty;
    public string LocationCode { get; set; } = string.Empty;
    public int Quantity { get; set; }
}
