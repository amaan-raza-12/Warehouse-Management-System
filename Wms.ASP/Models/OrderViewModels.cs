using System.ComponentModel.DataAnnotations;
using Wms.Domain.Entities;

namespace Wms.ASP.Models;

public class OrderListViewModel
{
    public int Id { get; set; }
    public string OrderNumber { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public DateTime OrderDate { get; set; }
    public OrderStatus Status { get; set; }
    public decimal TotalAmount { get; set; }
}

public class CreateOrderViewModel
{
    [Required]
    public int CustomerId { get; set; }
    
    [Required]
    public int WarehouseId { get; set; }
    
    public string? Notes { get; set; }

    public List<OrderLineViewModel> Lines { get; set; } = new();
}

public class OrderLineViewModel
{
    [Required]
    public string ItemSku { get; set; } = string.Empty;
    
    [Required]
    [Range(0.01, 1000000)]
    public decimal Quantity { get; set; }
    
    [Required]
    [Range(0, 1000000)]
    public decimal UnitPrice { get; set; }
    
    public decimal Discount { get; set; }
}
