// Wms.Application/UseCases/Items/BulkCreateItemsUseCase.cs

using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Logging;
using Wms.Application.Common;
using Wms.Application.Common.Interfaces;
using Wms.Application.DTOs;
using Wms.Domain.Entities;
using Wms.Domain.Repositories;
using Wms.Domain.ValueObjects;

namespace Wms.Application.UseCases.Items;

public record BulkCreateItemResult(
    int TotalProcessed,
    int TotalCreated,
    List<string> ErroredSkus,
    List<string> Errors
);

public interface IBulkCreateItemsUseCase
{
    Task<Result<BulkCreateItemResult>> ExecuteAsync(IEnumerable<CreateItemRequest> requests, string userId,
        CancellationToken cancellationToken = default);
}

public class BulkCreateItemsUseCase : IBulkCreateItemsUseCase
{
    private readonly ILogger<BulkCreateItemsUseCase> _logger;
    private readonly IUnitOfWork _unitOfWork;
    private readonly IDistributedCache _cache;
    private readonly ITenantProvider _tenantProvider;

    public BulkCreateItemsUseCase(IUnitOfWork unitOfWork, ILogger<BulkCreateItemsUseCase> logger, IDistributedCache cache, ITenantProvider tenantProvider)
    {
        _unitOfWork = unitOfWork;
        _logger = logger;
        _cache = cache;
        _tenantProvider = tenantProvider;
    }

    public async Task<Result<BulkCreateItemResult>> ExecuteAsync(IEnumerable<CreateItemRequest> requests, string userId,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var requestList = requests.ToList();
            if (!requestList.Any())
                return Result.Success(new BulkCreateItemResult(0, 0, new(), new()));

            var errors = new List<string>();
            var erroredSkus = new List<string>();
            var itemsToCreate = new List<Item>();

            // Check for duplicate SKUs in the request itself
            var duplicateRequestSkus = requestList
                .GroupBy(r => r.Sku.ToUpperInvariant())
                .Where(g => g.Count() > 1)
                .Select(g => g.Key)
                .ToList();

            if (duplicateRequestSkus.Any())
            {
                errors.Add($"Duplicate SKUs found in the import file: {string.Join(", ", duplicateRequestSkus)}");
                erroredSkus.AddRange(duplicateRequestSkus);
            }

            // Filter out internal duplicates
            var uniqueRequests = requestList
                .GroupBy(r => r.Sku.ToUpperInvariant())
                .Select(g => g.First())
                .ToList();

            var requestedSkus = uniqueRequests.Select(r => r.Sku).ToList();

            // Query DB for existing SKUs
            var existingSkus = await _unitOfWork.Items.GetExistingSkusAsync(requestedSkus, cancellationToken);
            var existingSkuSet = existingSkus.Select(s => s.ToUpperInvariant()).ToHashSet();

            foreach (var req in uniqueRequests)
            {
                var upperSku = req.Sku.ToUpperInvariant();

                if (existingSkuSet.Contains(upperSku))
                {
                    errors.Add($"Item with SKU '{req.Sku}' already exists.");
                    erroredSkus.Add(req.Sku);
                    continue;
                }

                // Create new item with expanded fields
                var item = new Item(
                    req.Sku,
                    req.Name,
                    req.UnitOfMeasure,
                    req.RequiresLot,
                    req.RequiresSerial);

                if (!string.IsNullOrWhiteSpace(req.Description))
                    item.UpdateDetails(req.Name, req.Description);

                if (!string.IsNullOrWhiteSpace(req.ImageUrl))
                    item.SetImageUrl(req.ImageUrl);

                // Set expanded fields
                item.SetCategory(req.Category);
                item.SetCondition(req.Condition);
                item.SetPricing(req.UnitSellingPrice, req.MinOrderQuantity);
                item.SetWarehouseInfo(req.ReorderPoint, req.BinLocation, req.SecondaryLocation,
                    req.PackSize, req.WeightLbs, req.BoxLengthIn, req.BoxWidthIn, req.BoxHeightIn, req.StorageNotes);
                item.SetFinancials(req.CostPrice, req.LandedCost);
                item.SetIdentification(req.ArCatalogCode, req.SupplierSku);
                item.SetSupplierInfo(req.SupplierId, req.PiInvoiceReference, req.LeadTime, req.LastPurchaseDate, req.LastPurchaseQty);
                item.SetShipmentInfo(req.ShipmentContainerRef, req.UsArrivalDate, req.PortOfEntry, req.DutyTariffRate);
                item.SetOwnerNotes(req.OwnerNotes, req.SupplierRemark);

                // Barcodes
                if (req.Barcodes?.Any() == true)
                {
                    foreach (var barcodeValue in req.Barcodes)
                    {
                        if (!string.IsNullOrWhiteSpace(barcodeValue))
                            item.AddBarcode(new Barcode(barcodeValue));
                    }
                }

                itemsToCreate.Add(item);
            }

            if (itemsToCreate.Any())
            {
                await _unitOfWork.Items.AddRangeAsync(itemsToCreate, cancellationToken);
                await _unitOfWork.SaveChangesAsync(cancellationToken);

                // Invalidate the cache
                var tenantIdValue = _tenantProvider.GetTenantId();
                var tenantIdString = tenantIdValue == Guid.Empty ? "default" : tenantIdValue.ToString();
                await _cache.RemoveAsync($"items_{tenantIdString}", cancellationToken);

                _logger.LogInformation("Bulk item creation: {Count} items created by {UserId}", itemsToCreate.Count, userId);
            }

            var result = new BulkCreateItemResult(
                TotalProcessed: requestList.Count,
                TotalCreated: itemsToCreate.Count,
                ErroredSkus: erroredSkus.Distinct().ToList(),
                Errors: errors
            );

            return Result.Success(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error bulk creating items");
            return Result.Failure<BulkCreateItemResult>($"Error bulk creating items: {ex.Message}");
        }
    }
}
