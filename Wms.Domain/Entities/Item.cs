// Wms.Domain/Entities/Item.cs

using Wms.Domain.Common;
using Wms.Domain.ValueObjects;

namespace Wms.Domain.Entities;

public enum ProductStatus
{
    Draft,
    Active,
    Inactive,
    OutOfStock // auto-set when qty = 0
}

public class Item : Entity
{
    private readonly List<Barcode> _barcodes = new();
    private readonly List<ItemOemPartNumber> _oemPartNumbers = new();
    private readonly List<ItemPhoto> _photos = new();
    private readonly List<VehicleFitment> _vehicleFitments = new();
    private readonly List<BulkPricingTier> _bulkPricingTiers = new();

    // EF Constructor
    private Item()
    {
    }

    public Item(string sku, string name, string unitOfMeasure = "EA", bool requiresLot = false, bool requiresSerial = false)
    {
        if (string.IsNullOrWhiteSpace(sku))
            throw new ArgumentException("SKU is required", nameof(sku));

        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Name is required", nameof(name));

        Sku = sku.Trim().ToUpperInvariant();
        Name = name.Trim();
        UnitOfMeasure = (unitOfMeasure ?? "EA").Trim();
        RequiresLot = requiresLot;
        RequiresSerial = requiresSerial;
    }

    // ═══════════════════════════════════════
    // SECTION 1 — IDENTIFICATION
    // ═══════════════════════════════════════
    public string Sku { get; }                                         // Field 1: Part No. (REQUIRED)
    // Field 2: OEM Part Numbers → _oemPartNumbers collection
    public string? ArCatalogCode { get; private set; }                 // Field 3: AR Catalog Code (OPTIONAL)
    public string? SupplierSku { get; private set; }                   // Field 4: Supplier SKU (OPTIONAL, Owner only)

    // ═══════════════════════════════════════
    // SECTION 2 — PRODUCT DETAILS
    // ═══════════════════════════════════════
    public string Name { get; private set; }                           // Field 5: Product Name (REQUIRED)
    public string Description { get; private set; } = string.Empty;    // Extended description
    public string Category { get; private set; } = "Other";            // Field 6: Category (REQUIRED)
    public string Condition { get; private set; } = "New (Aftermarket)"; // Field 7: Condition (REQUIRED)
    // Field 8: Product Photos → _photos collection
    public ProductStatus Status { get; private set; } = ProductStatus.Draft; // System field

    // ═══════════════════════════════════════
    // SECTION 4 — PRICING
    // ═══════════════════════════════════════
    public decimal UnitSellingPrice { get; private set; }              // Field 16: REQUIRED
    public int MinOrderQuantity { get; private set; } = 1;            // Field 17: default 1
    // Field 18: Bulk Pricing Tiers → _bulkPricingTiers collection

    // ═══════════════════════════════════════
    // SECTION 5 — STOCK & WAREHOUSE (Staff/Owner only)
    // ═══════════════════════════════════════
    // Field 19: Qty on Hand → lives in Stock entity (computed from Stock table)
    public int ReorderPoint { get; private set; }                      // Field 20: REQUIRED
    public string BinLocation { get; private set; } = string.Empty;    // Field 21: REQUIRED
    public string? SecondaryLocation { get; private set; }             // Field 22
    public int? PackSize { get; private set; }                         // Field 23
    public DateTime? LastReceivedDate { get; private set; }            // Field 24
    public int? LastReceivedQty { get; private set; }                  // Field 25
    public string? ConditionOnReceipt { get; private set; }            // Field 26: Good|Damaged|Repackaged
    public decimal? WeightLbs { get; private set; }                    // Field 27
    public decimal? BoxLengthIn { get; private set; }                  // Field 28
    public decimal? BoxWidthIn { get; private set; }                   // Field 29
    public decimal? BoxHeightIn { get; private set; }                  // Field 30
    public string? StorageNotes { get; private set; }                  // Field 31
    public string? ReceivingNote { get; private set; }                 // Field 32

    // ═══════════════════════════════════════
    // SECTION 6 — FINANCIAL (Owner only)
    // ═══════════════════════════════════════
    public decimal? CostPrice { get; private set; }                    // Field 33: REQUIRED for Owner
    public decimal? LandedCost { get; private set; }                   // Field 34

    // ═══════════════════════════════════════
    // SECTION 7 — SUPPLIER & PROCUREMENT (Owner only)
    // ═══════════════════════════════════════
    public int? SupplierId { get; private set; }                       // Field 35: FK to Supplier
    // Field 36: Supplier Contact → on Supplier entity
    public string? PiInvoiceReference { get; private set; }            // Field 37
    public string? LeadTime { get; private set; }                      // Field 38
    public DateTime? LastPurchaseDate { get; private set; }            // Field 39
    public int? LastPurchaseQty { get; private set; }                  // Field 40

    // ═══════════════════════════════════════
    // SECTION 8 — SHIPMENT TRACKING (Owner only)
    // ═══════════════════════════════════════
    public string? ShipmentContainerRef { get; private set; }          // Field 41
    public DateTime? UsArrivalDate { get; private set; }               // Field 42
    public string? PortOfEntry { get; private set; }                   // Field 43
    public decimal? DutyTariffRate { get; private set; }               // Field 44

    // ═══════════════════════════════════════
    // SECTION 9 — INTERNAL NOTES (Owner only)
    // ═══════════════════════════════════════
    public string? OwnerNotes { get; private set; }                    // Field 45
    public string? SupplierRemark { get; private set; }                // Field 46

    // ═══════════════════════════════════════
    // LEGACY / BACKWARD COMPAT
    // ═══════════════════════════════════════
    public string UnitOfMeasure { get; private set; }
    public bool IsActive { get; private set; } = true;
    public bool RequiresLot { get; private set; }
    public bool RequiresSerial { get; private set; }
    public int ShelfLifeDays { get; private set; }
    public string ImageUrl { get; private set; } = string.Empty;       // Deprecated — use Photos

    // ═══════════════════════════════════════
    // NAVIGATION PROPERTIES
    // ═══════════════════════════════════════
    public IReadOnlyList<Barcode> Barcodes => _barcodes.AsReadOnly();
    public IReadOnlyList<ItemOemPartNumber> OemPartNumbers => _oemPartNumbers.AsReadOnly();
    public IReadOnlyList<ItemPhoto> Photos => _photos.AsReadOnly();
    public IReadOnlyList<VehicleFitment> VehicleFitments => _vehicleFitments.AsReadOnly();
    public IReadOnlyList<BulkPricingTier> BulkPricingTiers => _bulkPricingTiers.AsReadOnly();
    public Supplier? Supplier { get; private set; }

    // ═══════════════════════════════════════
    // BARCODE METHODS (existing)
    // ═══════════════════════════════════════
    public void AddBarcode(Barcode barcode)
    {
        if (_barcodes.Contains(barcode))
            throw new InvalidOperationException($"Barcode {barcode} already exists for item {Sku}");

        _barcodes.Add(barcode);
        SetUpdatedAt();
    }

    public void RemoveBarcode(Barcode barcode)
    {
        if (!_barcodes.Contains(barcode))
            throw new InvalidOperationException($"Barcode {barcode} does not exist for item {Sku}");

        _barcodes.Remove(barcode);
        SetUpdatedAt();
    }

    // ═══════════════════════════════════════
    // SECTION 1 METHODS
    // ═══════════════════════════════════════
    public void SetIdentification(string? arCatalogCode, string? supplierSku)
    {
        ArCatalogCode = arCatalogCode?.Trim();
        SupplierSku = supplierSku?.Trim();
        SetUpdatedAt();
    }

    // ═══════════════════════════════════════
    // SECTION 2 METHODS
    // ═══════════════════════════════════════
    public void UpdateDetails(string name, string description = "")
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Name is required", nameof(name));

        Name = name.Trim();
        Description = description?.Trim() ?? string.Empty;
        SetUpdatedAt();
    }

    public void SetCategory(string category)
    {
        if (string.IsNullOrWhiteSpace(category))
            throw new ArgumentException("Category is required", nameof(category));

        Category = category.Trim();
        SetUpdatedAt();
    }

    public void SetCondition(string condition)
    {
        if (string.IsNullOrWhiteSpace(condition))
            throw new ArgumentException("Condition is required", nameof(condition));

        Condition = condition.Trim();
        SetUpdatedAt();
    }

    public void SetStatus(ProductStatus status)
    {
        Status = status;
        IsActive = status == ProductStatus.Active;
        SetUpdatedAt();
    }

    public void SetImageUrl(string imageUrl)
    {
        ImageUrl = imageUrl?.Trim() ?? string.Empty;
        SetUpdatedAt();
    }

    // ═══════════════════════════════════════
    // SECTION 4 METHODS — PRICING
    // ═══════════════════════════════════════
    public void SetPricing(decimal unitSellingPrice, int minOrderQuantity = 1)
    {
        if (unitSellingPrice < 0)
            throw new ArgumentException("Selling price cannot be negative", nameof(unitSellingPrice));
        if (minOrderQuantity < 1)
            throw new ArgumentException("Minimum order qty must be at least 1", nameof(minOrderQuantity));

        UnitSellingPrice = unitSellingPrice;
        MinOrderQuantity = minOrderQuantity;
        SetUpdatedAt();
    }

    // ═══════════════════════════════════════
    // SECTION 5 METHODS — STOCK & WAREHOUSE
    // ═══════════════════════════════════════
    public void SetWarehouseInfo(int reorderPoint, string binLocation, string? secondaryLocation = null,
        int? packSize = null, decimal? weightLbs = null,
        decimal? boxLengthIn = null, decimal? boxWidthIn = null, decimal? boxHeightIn = null,
        string? storageNotes = null)
    {
        if (reorderPoint < 0)
            throw new ArgumentException("Reorder point cannot be negative", nameof(reorderPoint));

        ReorderPoint = reorderPoint;
        BinLocation = binLocation?.Trim() ?? string.Empty;
        SecondaryLocation = secondaryLocation?.Trim();
        PackSize = packSize;
        WeightLbs = weightLbs;
        BoxLengthIn = boxLengthIn;
        BoxWidthIn = boxWidthIn;
        BoxHeightIn = boxHeightIn;
        StorageNotes = storageNotes?.Trim();
        SetUpdatedAt();
    }

    public void RecordReceiving(DateTime receivedDate, int qty, string? conditionOnReceipt = null, string? receivingNote = null)
    {
        LastReceivedDate = receivedDate;
        LastReceivedQty = qty;
        ConditionOnReceipt = conditionOnReceipt?.Trim();
        ReceivingNote = receivingNote?.Trim();
        SetUpdatedAt();
    }

    // ═══════════════════════════════════════
    // SECTION 6 METHODS — FINANCIAL
    // ═══════════════════════════════════════
    public void SetFinancials(decimal? costPrice, decimal? landedCost = null)
    {
        if (costPrice.HasValue && costPrice.Value < 0)
            throw new ArgumentException("Cost price cannot be negative", nameof(costPrice));

        CostPrice = costPrice;
        LandedCost = landedCost;
        SetUpdatedAt();
    }

    /// <summary>
    /// Gross Margin % = (Sell - Cost) / Sell × 100
    /// Uses LandedCost if available, otherwise CostPrice.
    /// </summary>
    public decimal? GetGrossMarginPercent()
    {
        var cost = LandedCost ?? CostPrice;
        if (cost == null || UnitSellingPrice == 0) return null;
        return (UnitSellingPrice - cost.Value) / UnitSellingPrice * 100;
    }

    // ═══════════════════════════════════════
    // SECTION 7 METHODS — SUPPLIER / PROCUREMENT
    // ═══════════════════════════════════════
    public void SetSupplierInfo(int? supplierId, string? piInvoiceReference = null,
        string? leadTime = null, DateTime? lastPurchaseDate = null, int? lastPurchaseQty = null)
    {
        SupplierId = supplierId;
        PiInvoiceReference = piInvoiceReference?.Trim();
        LeadTime = leadTime?.Trim();
        LastPurchaseDate = lastPurchaseDate;
        LastPurchaseQty = lastPurchaseQty;
        SetUpdatedAt();
    }

    // ═══════════════════════════════════════
    // SECTION 8 METHODS — SHIPMENT TRACKING
    // ═══════════════════════════════════════
    public void SetShipmentInfo(string? containerRef, DateTime? usArrivalDate = null,
        string? portOfEntry = null, decimal? dutyTariffRate = null)
    {
        ShipmentContainerRef = containerRef?.Trim();
        UsArrivalDate = usArrivalDate;
        PortOfEntry = portOfEntry?.Trim();
        DutyTariffRate = dutyTariffRate;
        SetUpdatedAt();
    }

    // ═══════════════════════════════════════
    // SECTION 9 METHODS — INTERNAL NOTES
    // ═══════════════════════════════════════
    public void SetOwnerNotes(string? ownerNotes, string? supplierRemark = null)
    {
        OwnerNotes = ownerNotes?.Trim();
        SupplierRemark = supplierRemark?.Trim();
        SetUpdatedAt();
    }

    // ═══════════════════════════════════════
    // LEGACY METHODS (backward compat)
    // ═══════════════════════════════════════
    public void SetShelfLife(int days)
    {
        if (days < 0)
            throw new ArgumentException("Shelf life cannot be negative", nameof(days));

        ShelfLifeDays = days;
        SetUpdatedAt();
    }

    public void Deactivate()
    {
        IsActive = false;
        Status = ProductStatus.Inactive;
        SetUpdatedAt();
    }

    public void Activate()
    {
        IsActive = true;
        Status = ProductStatus.Active;
        SetUpdatedAt();
    }
}