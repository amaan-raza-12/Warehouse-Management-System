using Wms.Domain.Common;

namespace Wms.Domain.Entities;

public class OrderLine : Entity
{
    public int OrderId { get; private set; }
    public string ItemSku { get; private set; }
    public decimal Quantity { get; private set; }
    public decimal UnitPrice { get; private set; }
    public decimal Discount { get; private set; }
    public decimal DiscountPercent { get; private set; }
    
    public decimal LineTotal => DiscountPercent > 0 
        ? (Quantity * UnitPrice) * (1 - DiscountPercent / 100m)
        : (Quantity * UnitPrice) - Discount;

    // Navigation properties
    public Order Order { get; private set; } = null!;
    public Item Item { get; private set; } = null!;

    private OrderLine() { } // EF Core

    internal OrderLine(int orderId, string itemSku, decimal quantity, decimal unitPrice, decimal discount = 0m, decimal discountPercent = 0m)
    {
        OrderId = orderId;
        ItemSku = itemSku;
        Quantity = quantity;
        UnitPrice = unitPrice;
        Discount = discount;
        DiscountPercent = discountPercent;
    }

    public void UpdateQuantity(decimal newQuantity)
    {
        if (newQuantity <= 0)
            throw new ArgumentException("Quantity must be greater than zero.", nameof(newQuantity));
            
        Quantity = newQuantity;
        SetUpdatedAt();
    }
    
    public void ApplyDiscount(decimal discountAmount, decimal discountPercent = 0m)
    {
        if (discountAmount < 0)
            throw new ArgumentException("Discount amount cannot be negative.", nameof(discountAmount));
        if (discountPercent < 0 || discountPercent > 100)
            throw new ArgumentException("Discount percent must be between 0 and 100.", nameof(discountPercent));
            
        Discount = discountAmount;
        DiscountPercent = discountPercent;
        SetUpdatedAt();
    }
}
