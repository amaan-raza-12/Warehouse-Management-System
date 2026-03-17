using Microsoft.AspNetCore.Mvc;
using Wms.Application.UseCases.Customers;
using Wms.Application.UseCases.Orders;

namespace Wms.ASP.Controllers.Api;

/// <summary>
/// Headless API for Order management.
/// </summary>
public class ApiOrdersController : ApiControllerBase
{
    private readonly IGetOrdersUseCase _getOrdersUseCase;
    private readonly ICreateOrderUseCase _createOrderUseCase;
    private readonly IGetCustomersUseCase _getCustomersUseCase;
    private readonly IGetOrderPickListUseCase _getOrderPickListUseCase;

    public ApiOrdersController(
        IGetOrdersUseCase getOrdersUseCase,
        ICreateOrderUseCase createOrderUseCase,
        IGetCustomersUseCase getCustomersUseCase,
        IGetOrderPickListUseCase getOrderPickListUseCase)
    {
        _getOrdersUseCase = getOrdersUseCase;
        _createOrderUseCase = createOrderUseCase;
        _getCustomersUseCase = getCustomersUseCase;
        _getOrderPickListUseCase = getOrderPickListUseCase;
    }

    /// <summary>
    /// GET /api/apiorders
    /// Returns all orders for the current tenant.
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var orders = await _getOrdersUseCase.GetAllAsync();

        var dto = orders.Select(o => new OrderDto
        {
            Id = o.Id,
            OrderNumber = o.OrderNumber,
            CustomerName = o.Customer?.Name ?? "Unknown",
            OrderDate = o.OrderDate,
            Status = o.Status.ToString(),
            TotalAmount = o.TotalAmount,
            LineCount = o.OrderLines?.Count ?? 0
        });

        return Ok(dto);
    }

    /// <summary>
    /// GET /api/apiorders/pending
    /// Returns orders that are not yet fulfilled or cancelled.
    /// </summary>
    [HttpGet("pending")]
    public async Task<IActionResult> GetPending()
    {
        var orders = await _getOrdersUseCase.GetPendingAsync();

        var dto = orders.Select(o => new OrderDto
        {
            Id = o.Id,
            OrderNumber = o.OrderNumber,
            CustomerName = o.Customer?.Name ?? "Unknown",
            OrderDate = o.OrderDate,
            Status = o.Status.ToString(),
            TotalAmount = o.TotalAmount,
            LineCount = o.OrderLines?.Count ?? 0
        });

        return Ok(dto);
    }

    /// <summary>
    /// GET /api/apiorders/{id}
    /// Returns a single order with its lines.
    /// </summary>
    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var order = await _getOrdersUseCase.GetByIdAsync(id);
        if (order == null)
            return Fail("Order not found.", 404);

        return Ok(order);
    }

    /// <summary>
    /// GET /api/apiorders/{id}/pick-list
    /// Returns the order pick list with FIFO suggestions.
    /// </summary>
    [HttpGet("{id}/pick-list")]
    public async Task<IActionResult> GetPickList(int id)
    {
        var pickList = await _getOrderPickListUseCase.ExecuteAsync(id);
        if (pickList == null)
            return Fail("Order not found.", 404);

        return Ok(pickList);
    }

    /// <summary>
    /// POST /api/apiorders
    /// Creates a new order.
    /// </summary>
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateOrderRequest request)
    {
        if (!ModelState.IsValid)
            return Fail("Invalid order data.");

        try
        {
            var lines = request.Lines
                .Where(l => !string.IsNullOrWhiteSpace(l.ItemSku))
                .Select(l => (l.ItemSku, l.Quantity, l.UnitPrice, l.Discount))
                .ToList();

            if (!lines.Any())
                return Fail("At least one valid order line is required.");

            var order = await _createOrderUseCase.ExecuteAsync(
                request.CustomerId, request.WarehouseId, request.Notes, lines);

            return Ok(new OrderResponse { OrderId = order.Id, OrderNumber = order.OrderNumber }, "Order created successfully.");
        }
        catch (Exception ex)
        {
            return Fail($"Failed to create order: {ex.Message}");
        }
    }
}

// ── DTOs ──────────────────────────────────────────────────────────────
public class OrderDto
{
    public int Id { get; set; }
    public string OrderNumber { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public DateTime OrderDate { get; set; }
    public string Status { get; set; } = string.Empty;
    public decimal TotalAmount { get; set; }
    public int LineCount { get; set; }
}

public class CreateOrderRequest
{
    public int CustomerId { get; set; }
    public int WarehouseId { get; set; }
    public string? Notes { get; set; }
    public List<OrderLineRequest> Lines { get; set; } = new();
}

public class OrderLineRequest
{
    public string ItemSku { get; set; } = string.Empty;
    public decimal Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal Discount { get; set; }
}
