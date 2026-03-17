// Wms.Application/UseCases/Items/CreateItemUseCase.cs

using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Logging;
using Wms.Application.Common;
using Wms.Application.Common.Interfaces;
using Wms.Application.DTOs;
using Wms.Domain.Entities;
using Wms.Domain.Repositories;
using Wms.Domain.ValueObjects;

namespace Wms.Application.UseCases.Items;

public interface ICreateItemUseCase
{
    Task<Result<ItemDto>> ExecuteAsync(CreateItemRequest request, string userId,
        CancellationToken cancellationToken = default);
}

public interface IUpdateItemUseCase
{
    Task<Result<ItemDto>> ExecuteAsync(UpdateItemRequest request, string userId,
        CancellationToken cancellationToken = default);
}

public interface IDeleteItemUseCase
{
    Task<Result> ExecuteAsync(int itemId, string userId,
        CancellationToken cancellationToken = default);
}

public class CreateItemUseCase : ICreateItemUseCase
{
    private readonly ILogger<CreateItemUseCase> _logger;
    private readonly IUnitOfWork _unitOfWork;
    private readonly IDistributedCache _cache;
    private readonly ITenantProvider _tenantProvider;

    public CreateItemUseCase(IUnitOfWork unitOfWork, ILogger<CreateItemUseCase> logger, IDistributedCache cache, ITenantProvider tenantProvider)
    {
        _unitOfWork = unitOfWork;
        _logger = logger;
        _cache = cache;
        _tenantProvider = tenantProvider;
    }

    public async Task<Result<ItemDto>> ExecuteAsync(CreateItemRequest request, string userId,
        CancellationToken cancellationToken = default)
    {
        try
        {
            // Check if SKU already exists
            var existingItem = await _unitOfWork.Items.GetBySkuAsync(request.Sku, cancellationToken);
            if (existingItem != null)
                return Result.Failure<ItemDto>($"Item with SKU '{request.Sku}' already exists");

            // Create new item
            var item = new Item(
                request.Sku,
                request.Name,
                request.UnitOfMeasure,
                request.RequiresLot,
                request.RequiresSerial);

            // Section 1 — Identification
            item.SetIdentification(request.ArCatalogCode, request.SupplierSku);

            // Section 2 — Product Details
            if (!string.IsNullOrWhiteSpace(request.Description))
                item.UpdateDetails(request.Name, request.Description);

            item.SetCategory(request.Category);
            item.SetCondition(request.Condition);

            if (!string.IsNullOrWhiteSpace(request.ImageUrl))
                item.SetImageUrl(request.ImageUrl);

            // Section 4 — Pricing
            item.SetPricing(request.UnitSellingPrice, request.MinOrderQuantity);

            // Section 5 — Stock & Warehouse
            item.SetWarehouseInfo(
                request.ReorderPoint, request.BinLocation, request.SecondaryLocation,
                request.PackSize, request.WeightLbs,
                request.BoxLengthIn, request.BoxWidthIn, request.BoxHeightIn,
                request.StorageNotes);

            // Section 6 — Financial
            item.SetFinancials(request.CostPrice, request.LandedCost);

            // Section 7 — Supplier
            item.SetSupplierInfo(request.SupplierId, request.PiInvoiceReference,
                request.LeadTime, request.LastPurchaseDate, request.LastPurchaseQty);

            // Section 8 — Shipment
            item.SetShipmentInfo(request.ShipmentContainerRef, request.UsArrivalDate,
                request.PortOfEntry, request.DutyTariffRate);

            // Section 9 — Notes
            item.SetOwnerNotes(request.OwnerNotes, request.SupplierRemark);

            // Add barcodes
            if (request.Barcodes?.Any() == true)
            {
                foreach (var barcodeValue in request.Barcodes)
                {
                    if (!string.IsNullOrWhiteSpace(barcodeValue))
                        item.AddBarcode(new Barcode(barcodeValue));
                }
            }

            await _unitOfWork.Items.AddAsync(item, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            // Add child entities after we have the item ID
            // OEM Part Numbers (Section 1, Field 2)
            if (request.OemPartNumbers?.Any() == true)
            {
                foreach (var oem in request.OemPartNumbers)
                {
                    if (!string.IsNullOrWhiteSpace(oem))
                    {
                        var oemEntity = new ItemOemPartNumber(item.Id, oem);
                        _unitOfWork.Context.Set<ItemOemPartNumber>().Add(oemEntity);
                    }
                }
            }

            // Vehicle Fitments (Section 3)
            if (request.VehicleFitments?.Any() == true)
            {
                foreach (var f in request.VehicleFitments)
                {
                    var fitment = new VehicleFitment(item.Id, f.Make, f.Model, f.YearFrom, f.YearTo,
                        f.Trim, f.Positions, f.AlsoFits);
                    _unitOfWork.Context.Set<VehicleFitment>().Add(fitment);
                }
            }

            // Bulk Pricing Tiers (Section 4, Field 18)
            if (request.BulkPricingTiers?.Any() == true)
            {
                foreach (var t in request.BulkPricingTiers)
                {
                    var tier = new BulkPricingTier(item.Id, t.QtyFrom, t.QtyTo, t.PricePerUnit);
                    _unitOfWork.Context.Set<BulkPricingTier>().Add(tier);
                }
            }

            await _unitOfWork.SaveChangesAsync(cancellationToken);

            // Invalidate cache
            await InvalidateCache(cancellationToken);

            _logger.LogInformation("Item created: {ItemSku} by {UserId}", request.Sku, userId);

            return Result.Success(ItemMapper.MapToDto(item));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating item {ItemSku}", request.Sku);
            return Result.Failure<ItemDto>($"Error creating item: {ex.Message}");
        }
    }

    private async Task InvalidateCache(CancellationToken cancellationToken)
    {
        var tenantIdValue = _tenantProvider.GetTenantId();
        var tenantIdString = tenantIdValue == Guid.Empty ? "default" : tenantIdValue.ToString();
        await _cache.RemoveAsync($"items_{tenantIdString}", cancellationToken);
    }
}

public class UpdateItemUseCase : IUpdateItemUseCase
{
    private readonly ILogger<UpdateItemUseCase> _logger;
    private readonly IUnitOfWork _unitOfWork;
    private readonly IDistributedCache _cache;
    private readonly ITenantProvider _tenantProvider;

    public UpdateItemUseCase(IUnitOfWork unitOfWork, ILogger<UpdateItemUseCase> logger, IDistributedCache cache, ITenantProvider tenantProvider)
    {
        _unitOfWork = unitOfWork;
        _logger = logger;
        _cache = cache;
        _tenantProvider = tenantProvider;
    }

    public async Task<Result<ItemDto>> ExecuteAsync(UpdateItemRequest request, string userId,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var item = await _unitOfWork.Items.GetByIdAsync(request.Id, cancellationToken);
            if (item == null)
                return Result.Failure<ItemDto>($"Item with ID {request.Id} not found");

            // Section 1
            item.SetIdentification(request.ArCatalogCode, request.SupplierSku);

            // Section 2
            item.UpdateDetails(request.Name, request.Description ?? "");
            item.SetCategory(request.Category);
            item.SetCondition(request.Condition);
            if (request.ImageUrl != null) item.SetImageUrl(request.ImageUrl);

            // Section 4
            item.SetPricing(request.UnitSellingPrice, request.MinOrderQuantity);

            // Section 5
            item.SetWarehouseInfo(
                request.ReorderPoint, request.BinLocation, request.SecondaryLocation,
                request.PackSize, request.WeightLbs,
                request.BoxLengthIn, request.BoxWidthIn, request.BoxHeightIn,
                request.StorageNotes);

            // Section 6
            item.SetFinancials(request.CostPrice, request.LandedCost);

            // Section 7
            item.SetSupplierInfo(request.SupplierId, request.PiInvoiceReference,
                request.LeadTime, request.LastPurchaseDate, request.LastPurchaseQty);

            // Section 8
            item.SetShipmentInfo(request.ShipmentContainerRef, request.UsArrivalDate,
                request.PortOfEntry, request.DutyTariffRate);

            // Section 9
            item.SetOwnerNotes(request.OwnerNotes, request.SupplierRemark);

            // Update barcodes (remove all, add new)
            var currentBarcodes = item.Barcodes.ToList();
            foreach (var barcode in currentBarcodes)
                item.RemoveBarcode(barcode);

            if (request.Barcodes?.Any() == true)
            {
                foreach (var barcodeValue in request.Barcodes)
                {
                    if (!string.IsNullOrWhiteSpace(barcodeValue))
                        item.AddBarcode(new Barcode(barcodeValue));
                }
            }

            // Update OEM Part Numbers — remove old, add new
            var existingOems = _unitOfWork.Context.Set<ItemOemPartNumber>()
                .Where(o => o.ItemId == item.Id).ToList();
            _unitOfWork.Context.Set<ItemOemPartNumber>().RemoveRange(existingOems);

            if (request.OemPartNumbers?.Any() == true)
            {
                foreach (var oem in request.OemPartNumbers)
                {
                    if (!string.IsNullOrWhiteSpace(oem))
                        _unitOfWork.Context.Set<ItemOemPartNumber>().Add(new ItemOemPartNumber(item.Id, oem));
                }
            }

            // Update Vehicle Fitments — remove old, add new
            var existingFitments = _unitOfWork.Context.Set<VehicleFitment>()
                .Where(v => v.ItemId == item.Id).ToList();
            _unitOfWork.Context.Set<VehicleFitment>().RemoveRange(existingFitments);

            if (request.VehicleFitments?.Any() == true)
            {
                foreach (var f in request.VehicleFitments)
                    _unitOfWork.Context.Set<VehicleFitment>().Add(
                        new VehicleFitment(item.Id, f.Make, f.Model, f.YearFrom, f.YearTo, f.Trim, f.Positions, f.AlsoFits));
            }

            // Update Bulk Pricing Tiers — remove old, add new
            var existingTiers = _unitOfWork.Context.Set<BulkPricingTier>()
                .Where(b => b.ItemId == item.Id).ToList();
            _unitOfWork.Context.Set<BulkPricingTier>().RemoveRange(existingTiers);

            if (request.BulkPricingTiers?.Any() == true)
            {
                foreach (var t in request.BulkPricingTiers)
                    _unitOfWork.Context.Set<BulkPricingTier>().Add(
                        new BulkPricingTier(item.Id, t.QtyFrom, t.QtyTo, t.PricePerUnit));
            }

            await _unitOfWork.Items.UpdateAsync(item, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            await InvalidateCache(cancellationToken);

            _logger.LogInformation("Item updated: {ItemSku} by {UserId}", item.Sku, userId);

            return Result.Success(ItemMapper.MapToDto(item));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating item {ItemId}", request.Id);
            return Result.Failure<ItemDto>($"Error updating item: {ex.Message}");
        }
    }

    private async Task InvalidateCache(CancellationToken cancellationToken)
    {
        var tenantIdValue = _tenantProvider.GetTenantId();
        var tenantIdString = tenantIdValue == Guid.Empty ? "default" : tenantIdValue.ToString();
        await _cache.RemoveAsync($"items_{tenantIdString}", cancellationToken);
    }
}

public class DeleteItemUseCase : IDeleteItemUseCase
{
    private readonly ILogger<DeleteItemUseCase> _logger;
    private readonly IUnitOfWork _unitOfWork;
    private readonly IDistributedCache _cache;
    private readonly ITenantProvider _tenantProvider;

    public DeleteItemUseCase(IUnitOfWork unitOfWork, ILogger<DeleteItemUseCase> logger, IDistributedCache cache, ITenantProvider tenantProvider)
    {
        _unitOfWork = unitOfWork;
        _logger = logger;
        _cache = cache;
        _tenantProvider = tenantProvider;
    }

    public async Task<Result> ExecuteAsync(int itemId, string userId,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var item = await _unitOfWork.Items.GetByIdAsync(itemId, cancellationToken);
            if (item == null)
                return Result.Failure($"Item with ID {itemId} not found");

            var stockItems = await _unitOfWork.Stock.GetByItemIdAsync(itemId, cancellationToken);
            if (stockItems.Any(s => s.QuantityAvailable.Value > 0))
                return Result.Failure("Cannot delete item with existing stock. Please adjust stock to zero first.");

            item.Deactivate();
            await _unitOfWork.Items.UpdateAsync(item, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            var tenantIdValue = _tenantProvider.GetTenantId();
            var tenantIdString = tenantIdValue == Guid.Empty ? "default" : tenantIdValue.ToString();
            await _cache.RemoveAsync($"items_{tenantIdString}", cancellationToken);

            _logger.LogInformation("Item deactivated: {ItemSku} by {UserId}", item.Sku, userId);

            return Result.Success();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting item {ItemId}", itemId);
            return Result.Failure($"Error deleting item: {ex.Message}");
        }
    }
}

// ══════════════════════════════════════
// SHARED MAPPER
// ══════════════════════════════════════
public static class ItemMapper
{
    public static ItemDto MapToDto(Item item)
    {
        return new ItemDto
        {
            Id = item.Id,
            Sku = item.Sku,
            OemPartNumbers = item.OemPartNumbers.Select(o => new OemPartNumberDto(o.Id, o.Value)).ToList(),
            ArCatalogCode = item.ArCatalogCode,
            SupplierSku = item.SupplierSku,
            Name = item.Name,
            Description = item.Description,
            Category = item.Category,
            Condition = item.Condition,
            Photos = item.Photos.OrderBy(p => p.SortOrder).Select(p => new ItemPhotoDto(p.Id, p.Url, p.SortOrder)).ToList(),
            Status = item.Status.ToString(),
            VehicleFitments = item.VehicleFitments.Select(v => new VehicleFitmentDto(
                v.Id, v.Make, v.Model, v.YearFrom, v.YearTo, v.Trim, v.Positions, v.AlsoFits)).ToList(),
            UnitSellingPrice = item.UnitSellingPrice,
            MinOrderQuantity = item.MinOrderQuantity,
            BulkPricingTiers = item.BulkPricingTiers.OrderBy(t => t.QtyFrom)
                .Select(t => new BulkPricingTierDto(t.Id, t.QtyFrom, t.QtyTo, t.PricePerUnit)).ToList(),
            ReorderPoint = item.ReorderPoint,
            BinLocation = item.BinLocation,
            SecondaryLocation = item.SecondaryLocation,
            PackSize = item.PackSize,
            LastReceivedDate = item.LastReceivedDate,
            LastReceivedQty = item.LastReceivedQty,
            ConditionOnReceipt = item.ConditionOnReceipt,
            WeightLbs = item.WeightLbs,
            BoxLengthIn = item.BoxLengthIn,
            BoxWidthIn = item.BoxWidthIn,
            BoxHeightIn = item.BoxHeightIn,
            StorageNotes = item.StorageNotes,
            ReceivingNote = item.ReceivingNote,
            CostPrice = item.CostPrice,
            LandedCost = item.LandedCost,
            GrossMarginPercent = item.GetGrossMarginPercent(),
            Supplier = item.Supplier != null ? new SupplierRefDto(item.Supplier.Id, item.Supplier.Name, item.Supplier.ContactInfo) : null,
            PiInvoiceReference = item.PiInvoiceReference,
            LeadTime = item.LeadTime,
            LastPurchaseDate = item.LastPurchaseDate,
            LastPurchaseQty = item.LastPurchaseQty,
            ShipmentContainerRef = item.ShipmentContainerRef,
            UsArrivalDate = item.UsArrivalDate,
            PortOfEntry = item.PortOfEntry,
            DutyTariffRate = item.DutyTariffRate,
            OwnerNotes = item.OwnerNotes,
            SupplierRemark = item.SupplierRemark,
            UnitOfMeasure = item.UnitOfMeasure,
            IsActive = item.IsActive,
            RequiresLot = item.RequiresLot,
            RequiresSerial = item.RequiresSerial,
            ShelfLifeDays = item.ShelfLifeDays,
            ImageUrl = item.ImageUrl,
            Barcodes = item.Barcodes.Select(b => b.Value).ToList(),
            CreatedAt = item.CreatedAt,
            UpdatedAt = item.UpdatedAt
        };
    }
}