using MediatR;
using Microsoft.Extensions.Logging;
using Wms.Application.Common;
using Wms.Application.DTOs;
using Wms.Domain.Entities;
using Wms.Domain.Repositories;
using Wms.Domain.Services;
using Wms.Domain.ValueObjects;

namespace Wms.Application.UseCases.Receiving;

public record ReceiveBatchItemDto(
    string ItemSku,
    string LocationCode,
    decimal Quantity,
    string? LotNumber,
    string? SerialNumber,
    string? ReferenceNumber,
    string? Notes
);

public record ReceiveBatchCommand(
    List<ReceiveBatchItemDto> Items,
    string UserId
) : IRequest<Result<List<ReceiptResultDto>>>;

public class ReceiveBatchCommandHandler : IRequestHandler<ReceiveBatchCommand, Result<List<ReceiptResultDto>>>
{
    private readonly ILogger<ReceiveBatchCommandHandler> _logger;
    private readonly IStockMovementService _stockMovementService;
    private readonly IUnitOfWork _unitOfWork;

    public ReceiveBatchCommandHandler(IUnitOfWork unitOfWork, IStockMovementService stockMovementService,
        ILogger<ReceiveBatchCommandHandler> logger)
    {
        _unitOfWork = unitOfWork;
        _stockMovementService = stockMovementService;
        _logger = logger;
    }

    public async Task<Result<List<ReceiptResultDto>>> Handle(ReceiveBatchCommand request, CancellationToken cancellationToken)
    {
        await _unitOfWork.BeginTransactionAsync(cancellationToken);
        try
        {
            var results = new List<ReceiptResultDto>();

            foreach (var itemRequest in request.Items)
            {
                // Validate item
                var item = await _unitOfWork.Items.GetBySkuAsync(itemRequest.ItemSku, cancellationToken);
                if (item == null)
                    throw new InvalidOperationException($"Item with SKU '{itemRequest.ItemSku}' not found");

                if (!item.IsActive)
                    throw new InvalidOperationException($"Item '{itemRequest.ItemSku}' is inactive");

                // Validate location
                var location = await _unitOfWork.Locations.GetByCodeAsync(itemRequest.LocationCode, cancellationToken);
                if (location == null)
                    throw new InvalidOperationException($"Location '{itemRequest.LocationCode}' not found");

                if (!location.IsReceivable)
                    throw new InvalidOperationException($"Location '{itemRequest.LocationCode}' is not receivable");

                if (!location.IsActive)
                    throw new InvalidOperationException($"Location '{itemRequest.LocationCode}' is inactive");

                // Handle lot creation if required
                int? lotId = null;
                if (item.RequiresLot && !string.IsNullOrWhiteSpace(itemRequest.LotNumber))
                {
                    lotId = await GetOrCreateLotIdAsync(item.Id, itemRequest.LotNumber, cancellationToken);
                }
                else if (item.RequiresLot)
                {
                    throw new InvalidOperationException($"Item '{itemRequest.ItemSku}' requires a lot number");
                }

                // Validate serial number requirement
                if (item.RequiresSerial && string.IsNullOrWhiteSpace(itemRequest.SerialNumber))
                    throw new InvalidOperationException($"Item '{itemRequest.ItemSku}' requires a serial number");

                // Create the receipt movement
                var quantity = new Quantity(itemRequest.Quantity);
                var movement = await _stockMovementService.ReceiveAsync(
                    item.Id, location.Id, quantity, request.UserId, lotId,
                    itemRequest.SerialNumber, itemRequest.ReferenceNumber, itemRequest.Notes, cancellationToken);

                // Need intermediate saves for cross-record validation triggers or ID generation
                await _unitOfWork.SaveChangesAsync(cancellationToken);

                results.Add(new ReceiptResultDto(
                    movement.Id,
                    itemRequest.ItemSku,
                    itemRequest.LocationCode,
                    itemRequest.Quantity,
                    itemRequest.LotNumber,
                    movement.Timestamp
                ));
            }

            await _unitOfWork.CommitTransactionAsync(cancellationToken);
            _logger.LogInformation("Batch received successfully: {Count} items by {UserId}", request.Items.Count, request.UserId);
            
            return Result.Success(results);
        }
        catch (Exception ex)
        {
            await _unitOfWork.RollbackTransactionAsync(cancellationToken);
            _logger.LogError(ex, "Error processing batch receiving");
            return Result.Failure<List<ReceiptResultDto>>($"Batch processing failed: {ex.Message}");
        }
    }

    private async Task<int> GetOrCreateLotIdAsync(int itemId, string lotNumber, CancellationToken cancellationToken)
    {
        var existingLot = await _unitOfWork.Lots.GetByNumberAndItemAsync(
            lotNumber.Trim().ToUpperInvariant(), itemId, cancellationToken);

        if (existingLot != null) return existingLot.Id;

        var newLot = new Lot(lotNumber, itemId, null, null);
        await _unitOfWork.Lots.AddAsync(newLot, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        
        return newLot.Id;
    }
}
