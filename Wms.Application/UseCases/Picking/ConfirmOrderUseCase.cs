using Wms.Domain.Entities;
using Wms.Domain.Enums;
using Wms.Domain.Repositories;
using Wms.Domain.ValueObjects;

namespace Wms.Application.UseCases.Picking;

public class ConfirmOrderUseCase : IConfirmOrderUseCase
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly Wms.Application.Services.IDiscountService _discountService;

    public ConfirmOrderUseCase(IUnitOfWork unitOfWork, Wms.Application.Services.IDiscountService discountService)
    {
        _unitOfWork = unitOfWork;
        _discountService = discountService;
    }

    public async Task ExecuteAsync(ConfirmOrderRequestDto request, string userId, CancellationToken cancellationToken = default)
    {
        await _unitOfWork.BeginTransactionAsync(cancellationToken);

        try
        {
            var order = await _unitOfWork.Orders.GetByIdAsync(request.OrderId, cancellationToken);
            if (order == null)
                throw new InvalidOperationException($"Order with ID {request.OrderId} not found.");

            if (order.Status == OrderStatus.Picked || order.Status == OrderStatus.Shipped || order.Status == OrderStatus.Cancelled || order.Status == OrderStatus.Invoiced)
                throw new InvalidOperationException($"Order is in {order.Status} status and cannot be modified.");

            var customer = await _unitOfWork.Customers.GetByIdAsync(order.CustomerId, cancellationToken);
            var customerTier = customer?.DiscountTier ?? TenantTier.Free;

            // Create dictionary of original needed lines
            var originalLines = order.OrderLines.ToDictionary(l => l.ItemSku);

            // Execute pick movements for each confirmed pick — inlined to avoid nested transactions
            foreach (var pickedItem in request.PickedItems)
            {
                if (pickedItem.Quantity <= 0) continue;

                var item = await _unitOfWork.Items.GetBySkuAsync(pickedItem.ItemSku, cancellationToken);
                if (item == null)
                    throw new InvalidOperationException($"Item with SKU {pickedItem.ItemSku} not found.");

                var location = await _unitOfWork.Locations.GetByCodeAsync(pickedItem.LocationCode, cancellationToken);
                if (location == null)
                    throw new InvalidOperationException($"Location {pickedItem.LocationCode} not found.");

                // Verify available stock
                var stock = await _unitOfWork.Stock.GetByItemAndLocationAsync(item.Id, location.Id, null, null, cancellationToken);
                if (stock == null || stock.GetAvailableQuantity().Value < pickedItem.Quantity)
                    throw new InvalidOperationException($"Insufficient stock for {pickedItem.ItemSku} at {pickedItem.LocationCode}.");

                // Create pick movement record
                var movement = Movement.CreatePick(item.Id, location.Id, new Quantity(pickedItem.Quantity), userId,
                    null, null, order.OrderNumber, "Order Fulfillment");
                await _unitOfWork.Movements.AddAsync(movement, cancellationToken);

                // Decrement stock
                stock.RemoveQuantity(new Quantity(pickedItem.Quantity));
                await _unitOfWork.Stock.UpdateAsync(stock, cancellationToken);
            }

            // Sync the exact picked quantities to the order lines.
            // If they picked less or nothing, update order line quantity so invoice matches reality.
            var pickedGrouped = request.PickedItems
                .GroupBy(p => p.ItemSku)
                .ToDictionary(g => g.Key, g => g.Sum(p => p.Quantity));

            var linesToProcess = order.OrderLines.ToList();

            foreach (var line in linesToProcess)
            {
                pickedGrouped.TryGetValue(line.ItemSku, out var actualPicked);

                if (actualPicked == 0)
                {
                    // Item was not picked at all — remove from order
                    order.RemoveOrderLine(line);
                }
                else if (actualPicked != line.Quantity)
                {
                    // Partial or over pick — adjust quantity to match reality
                    line.UpdateQuantity(actualPicked);
                }
            }

            // Check if there are newly added items not originally on the order
            foreach (var picked in pickedGrouped)
            {
                if (!originalLines.ContainsKey(picked.Key) && picked.Value > 0)
                {
                    var item = await _unitOfWork.Items.GetBySkuAsync(picked.Key, cancellationToken);
                    if (item != null)
                    {
                        // Look up the original order line's unit price if available, otherwise use 0
                        // Since this item was not on the original order, we need to find a price.
                        // Try to get price from existing order lines for reference, or default to 0.
                        var referencePrice = originalLines.Values.FirstOrDefault()?.UnitPrice ?? 0m;
                        var discountPercent = await _discountService.GetEffectiveDiscountAsync(item.Id, customerTier, cancellationToken);
                        order.AddOrderLine(picked.Key, picked.Value, referencePrice, discountPercent: discountPercent);
                    }
                }
            }

            // Re-calculate the grand total based on actual shipped quantities
            order.RecalculateTotal();

            // Set final status
            order.UpdateStatus(OrderStatus.Picked);

            // Flush all EF tracked changes to the database before committing
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _unitOfWork.CommitTransactionAsync(cancellationToken);
        }
        catch
        {
            await _unitOfWork.RollbackTransactionAsync(cancellationToken);
            throw;
        }
    }
}
