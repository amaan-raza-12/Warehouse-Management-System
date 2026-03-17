using Wms.Domain.Common;

namespace Wms.Domain.Entities;

/// <summary>
/// Quantity-based bulk pricing tiers (Section 4, Field 18).
/// Example: 1–5 pcs = $13.20, 6–11 pcs = $12.00, 12+ pcs = $10.50
/// Only shown to registered/logged-in customers.
/// </summary>
public class BulkPricingTier : Entity
{
    public int ItemId { get; private set; }
    public int QtyFrom { get; private set; }
    public int? QtyTo { get; private set; }        // null = unlimited (e.g. "12+")
    public decimal PricePerUnit { get; private set; }

    // Navigation
    public Item Item { get; private set; } = null!;

    private BulkPricingTier() { } // EF Core

    public BulkPricingTier(int itemId, int qtyFrom, int? qtyTo, decimal pricePerUnit)
    {
        if (qtyFrom < 1)
            throw new ArgumentException("Qty From must be at least 1", nameof(qtyFrom));
        if (qtyTo.HasValue && qtyTo.Value < qtyFrom)
            throw new ArgumentException("Qty To cannot be less than Qty From", nameof(qtyTo));
        if (pricePerUnit < 0)
            throw new ArgumentException("Price per unit cannot be negative", nameof(pricePerUnit));

        ItemId = itemId;
        QtyFrom = qtyFrom;
        QtyTo = qtyTo;
        PricePerUnit = pricePerUnit;
    }

    public void Update(int qtyFrom, int? qtyTo, decimal pricePerUnit)
    {
        if (qtyFrom < 1)
            throw new ArgumentException("Qty From must be at least 1", nameof(qtyFrom));
        if (qtyTo.HasValue && qtyTo.Value < qtyFrom)
            throw new ArgumentException("Qty To cannot be less than Qty From", nameof(qtyTo));
        if (pricePerUnit < 0)
            throw new ArgumentException("Price per unit cannot be negative", nameof(pricePerUnit));

        QtyFrom = qtyFrom;
        QtyTo = qtyTo;
        PricePerUnit = pricePerUnit;
        SetUpdatedAt();
    }
}
