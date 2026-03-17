using MediatR;
using Microsoft.Extensions.Logging;
using Wms.Application.Common;
using Wms.Domain.Repositories;
using Wms.Domain.Services;
using Wms.Domain.ValueObjects;

namespace Wms.Application.UseCases.Picking;

public record PickResultDto(
    int MovementId,
    string ItemSku,
    string FromLocationCode,
    decimal Quantity,
    string? OrderNumber,
    DateTime Timestamp
);

public record ShipOrderCommand(
    string ItemSku,
    string FromLocationCode,
    decimal Quantity,
    string? OrderNumber,
    string? LotNumber,
    string? SerialNumber,
    string? Notes,
    string UserId
) : IRequest<Result<PickResultDto>>;

public class ShipOrderCommandHandler : IRequestHandler<ShipOrderCommand, Result<PickResultDto>>
{
    private readonly ILogger<ShipOrderCommandHandler> _logger;
    private readonly IStockMovementService _stockMovementService;
    private readonly IUnitOfWork _unitOfWork;

    public ShipOrderCommandHandler(IUnitOfWork unitOfWork, IStockMovementService stockMovementService,
        ILogger<ShipOrderCommandHandler> logger)
    {
        _unitOfWork = unitOfWork;
        _stockMovementService = stockMovementService;
        _logger = logger;
    }

    public async Task<Result<PickResultDto>> Handle(ShipOrderCommand request, CancellationToken cancellationToken)
    {
        try
        {
            // Validate item exists
            var item = await _unitOfWork.Items.GetBySkuAsync(request.ItemSku, cancellationToken);
            if (item == null)
                return Result.Failure<PickResultDto>($"Item with SKU '{request.ItemSku}' not found");

            if (!item.IsActive)
                return Result.Failure<PickResultDto>($"Item '{request.ItemSku}' is inactive");

            // Validate location exists and is pickable
            var location = await _unitOfWork.Locations.GetByCodeAsync(request.FromLocationCode, cancellationToken);
            if (location == null)
                return Result.Failure<PickResultDto>($"Location '{request.FromLocationCode}' not found");

            if (!location.IsPickable)
                return Result.Failure<PickResultDto>($"Location '{request.FromLocationCode}' is not pickable");

            if (!location.IsActive)
                return Result.Failure<PickResultDto>($"Location '{request.FromLocationCode}' is inactive");

            // Validate stock availability
            var stock = await _unitOfWork.Stock.GetByItemAndLocationAsync(
                item.Id, location.Id, null, request.SerialNumber, cancellationToken);

            if (stock == null)
                return Result.Failure<PickResultDto>(
                    $"No stock found for item '{request.ItemSku}' in location '{request.FromLocationCode}'");

            var requestedQuantity = new Quantity(request.Quantity);
            if (stock.GetAvailableQuantity() < requestedQuantity)
                return Result.Failure<PickResultDto>(
                    $"Insufficient stock. Available: {stock.GetAvailableQuantity()}, Requested: {requestedQuantity}");

            // Create the pick movement
            var movement = await _stockMovementService.PickAsync(
                item.Id, location.Id, requestedQuantity, request.UserId,
                stock.LotId, request.SerialNumber, request.OrderNumber, request.Notes, cancellationToken);

            await _unitOfWork.SaveChangesAsync(cancellationToken);

            _logger.LogInformation(
                "Item {ItemSku} picked: {Quantity} from {LocationCode} by {UserId} for order {OrderNumber}",
                request.ItemSku, request.Quantity, request.FromLocationCode, request.UserId, request.OrderNumber);

            return Result.Success(new PickResultDto(
                movement.Id,
                request.ItemSku,
                request.FromLocationCode,
                request.Quantity,
                request.OrderNumber,
                movement.Timestamp
            ));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error picking item {ItemSku}", request.ItemSku);
            return Result.Failure<PickResultDto>($"Error picking item: {ex.Message}");
        }
    }
}
