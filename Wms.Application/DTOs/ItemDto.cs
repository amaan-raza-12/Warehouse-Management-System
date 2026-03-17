// Wms.Application/DTOs/ItemDto.cs

namespace Wms.Application.DTOs;

// ═══════════════════════════════════════
// SUB-DTOs for child collections
// ═══════════════════════════════════════

public record OemPartNumberDto(int Id, string Value);
public record ItemPhotoDto(int Id, string Url, int SortOrder);
public record VehicleFitmentDto(
    int Id, string Make, string Model, int YearFrom, int YearTo,
    string? Trim, string? Positions, string? AlsoFits);
public record BulkPricingTierDto(int Id, int QtyFrom, int? QtyTo, decimal PricePerUnit);
public record SupplierRefDto(int Id, string Name, string? ContactInfo);

// ═══════════════════════════════════════
// FULL ITEM DTO (Owner view — all 46 fields)
// ═══════════════════════════════════════

public class ItemDto
{
    // Section 1 — Identification
    public int Id { get; set; }
    public string Sku { get; set; } = string.Empty;
    public List<OemPartNumberDto> OemPartNumbers { get; set; } = new();
    public string? ArCatalogCode { get; set; }
    public string? SupplierSku { get; set; }               // Owner only

    // Section 2 — Product Details
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Category { get; set; } = "Other";
    public string Condition { get; set; } = "New (Aftermarket)";
    public List<ItemPhotoDto> Photos { get; set; } = new();
    public string Status { get; set; } = "Draft";

    // Section 3 — Vehicle Fitment
    public List<VehicleFitmentDto> VehicleFitments { get; set; } = new();

    // Section 4 — Pricing
    public decimal UnitSellingPrice { get; set; }
    public int MinOrderQuantity { get; set; } = 1;
    public List<BulkPricingTierDto> BulkPricingTiers { get; set; } = new();

    // Section 5 — Stock & Warehouse (Staff/Owner)
    public int ReorderPoint { get; set; }
    public string BinLocation { get; set; } = string.Empty;
    public string? SecondaryLocation { get; set; }
    public int? PackSize { get; set; }
    public DateTime? LastReceivedDate { get; set; }
    public int? LastReceivedQty { get; set; }
    public string? ConditionOnReceipt { get; set; }
    public decimal? WeightLbs { get; set; }
    public decimal? BoxLengthIn { get; set; }
    public decimal? BoxWidthIn { get; set; }
    public decimal? BoxHeightIn { get; set; }
    public string? StorageNotes { get; set; }
    public string? ReceivingNote { get; set; }

    // Section 6 — Financial (Owner only)
    public decimal? CostPrice { get; set; }
    public decimal? LandedCost { get; set; }
    public decimal? GrossMarginPercent { get; set; }        // Auto-calculated

    // Section 7 — Supplier & Procurement (Owner only)
    public SupplierRefDto? Supplier { get; set; }
    public string? PiInvoiceReference { get; set; }
    public string? LeadTime { get; set; }
    public DateTime? LastPurchaseDate { get; set; }
    public int? LastPurchaseQty { get; set; }

    // Section 8 — Shipment Tracking (Owner only)
    public string? ShipmentContainerRef { get; set; }
    public DateTime? UsArrivalDate { get; set; }
    public string? PortOfEntry { get; set; }
    public decimal? DutyTariffRate { get; set; }

    // Section 9 — Internal Notes (Owner only)
    public string? OwnerNotes { get; set; }
    public string? SupplierRemark { get; set; }

    // Legacy / System
    public string UnitOfMeasure { get; set; } = "EA";
    public bool IsActive { get; set; }
    public bool RequiresLot { get; set; }
    public bool RequiresSerial { get; set; }
    public int ShelfLifeDays { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public List<string> Barcodes { get; set; } = new();
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
}

// ═══════════════════════════════════════
// CREATE / UPDATE INPUT DTOs
// ═══════════════════════════════════════

public class CreateItemRequest
{
    // Section 1
    public string Sku { get; set; } = string.Empty;
    public List<string> OemPartNumbers { get; set; } = new();
    public string? ArCatalogCode { get; set; }
    public string? SupplierSku { get; set; }

    // Section 2
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string Category { get; set; } = "Other";
    public string Condition { get; set; } = "New (Aftermarket)";

    // Section 3
    public List<VehicleFitmentInput> VehicleFitments { get; set; } = new();

    // Section 4
    public decimal UnitSellingPrice { get; set; }
    public int MinOrderQuantity { get; set; } = 1;
    public List<BulkPricingTierInput> BulkPricingTiers { get; set; } = new();

    // Section 5
    public int ReorderPoint { get; set; }
    public string BinLocation { get; set; } = string.Empty;
    public string? SecondaryLocation { get; set; }
    public int? PackSize { get; set; }
    public decimal? WeightLbs { get; set; }
    public decimal? BoxLengthIn { get; set; }
    public decimal? BoxWidthIn { get; set; }
    public decimal? BoxHeightIn { get; set; }
    public string? StorageNotes { get; set; }

    // Section 6
    public decimal? CostPrice { get; set; }
    public decimal? LandedCost { get; set; }

    // Section 7
    public int? SupplierId { get; set; }
    public string? PiInvoiceReference { get; set; }
    public string? LeadTime { get; set; }
    public DateTime? LastPurchaseDate { get; set; }
    public int? LastPurchaseQty { get; set; }

    // Section 8
    public string? ShipmentContainerRef { get; set; }
    public DateTime? UsArrivalDate { get; set; }
    public string? PortOfEntry { get; set; }
    public decimal? DutyTariffRate { get; set; }

    // Section 9
    public string? OwnerNotes { get; set; }
    public string? SupplierRemark { get; set; }

    // Legacy
    public string UnitOfMeasure { get; set; } = "EA";
    public bool RequiresLot { get; set; }
    public bool RequiresSerial { get; set; }
    public string? ImageUrl { get; set; }
    public List<string> Barcodes { get; set; } = new();
}

public class UpdateItemRequest : CreateItemRequest
{
    public int Id { get; set; }
}

public class VehicleFitmentInput
{
    public string Make { get; set; } = string.Empty;
    public string Model { get; set; } = string.Empty;
    public int YearFrom { get; set; }
    public int YearTo { get; set; }
    public string? Trim { get; set; }
    public string? Positions { get; set; }
    public string? AlsoFits { get; set; }
}

public class BulkPricingTierInput
{
    public int QtyFrom { get; set; }
    public int? QtyTo { get; set; }
    public decimal PricePerUnit { get; set; }
}