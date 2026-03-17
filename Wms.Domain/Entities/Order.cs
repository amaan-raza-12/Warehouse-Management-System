using Wms.Domain.Common;

namespace Wms.Domain.Entities;

public enum OrderStatus
{
    Draft,
    Processing,
    Picked,
    Shipped,
    Cancelled,
    Invoiced
}

public class Order : Entity
{
    public string OrderNumber { get; private set; }
    public int CustomerId { get; private set; }
    public int WarehouseId { get; private set; }
    public OrderStatus Status { get; private set; }
    public DateTime OrderDate { get; private set; }
    public decimal TotalAmount { get; private set; }
    public string? Notes { get; private set; }

    // Navigation properties
    public Customer Customer { get; private set; } = null!;
    public Warehouse Warehouse { get; private set; } = null!;
    
    private readonly List<OrderLine> _orderLines = new();
    public IReadOnlyCollection<OrderLine> OrderLines => _orderLines.AsReadOnly();

    private Order() { } // EF Core

    public Order(string orderNumber, int customerId, int warehouseId)
    {
        OrderNumber = orderNumber;
        CustomerId = customerId;
        WarehouseId = warehouseId;
        Status = OrderStatus.Draft;
        OrderDate = DateTime.UtcNow;
        TotalAmount = 0m;
    }

    public void AddOrderLine(string itemSku, decimal quantity, decimal unitPrice, decimal discount = 0m, decimal discountPercent = 0m)
    {
        if (Status != OrderStatus.Draft && Status != OrderStatus.Processing)
            throw new InvalidOperationException("Cannot add lines to an order that is not in Draft or Processing status.");

        var line = new OrderLine(Id, itemSku, quantity, unitPrice, discount, discountPercent);
        _orderLines.Add(line);
        
        RecalculateTotal();
        SetUpdatedAt();
    }

    public void RemoveOrderLine(OrderLine line)
    {
        if (Status != OrderStatus.Draft && Status != OrderStatus.Processing)
            throw new InvalidOperationException("Cannot remove lines from an order that is not in Draft or Processing status.");

        _orderLines.Remove(line);
        RecalculateTotal();
        SetUpdatedAt();
    }

    public void UpdateStatus(OrderStatus newStatus)
    {
        Status = newStatus;
        SetUpdatedAt();
    }

    public void RecalculateTotal()
    {
        TotalAmount = _orderLines.Sum(l => l.LineTotal);
        SetUpdatedAt();
    }

    public void SetNotes(string? notes)
    {
        Notes = notes;
        SetUpdatedAt();
    }
}
