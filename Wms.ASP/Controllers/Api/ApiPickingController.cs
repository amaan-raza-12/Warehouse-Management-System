using MediatR;
using Microsoft.AspNetCore.Mvc;
using Wms.Application.UseCases.Picking;
using Wms.ASP.Authorization;

namespace Wms.ASP.Controllers.Api;

public class ApiPickOrderDto
{
    public string ItemSku { get; set; } = string.Empty;
    public string LocationCode { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public string OrderNumber { get; set; } = string.Empty;
    public string? LotNumber { get; set; }
    public string? SerialNumber { get; set; }
    public string? Notes { get; set; }
}

public class ApiPickingController : ApiControllerBase
{
    private const string CurrentUserId = "API_USER";
    private readonly IMediator _mediator;
    private readonly ILogger<ApiPickingController> _logger;
    private readonly IConfirmOrderUseCase _confirmOrderUseCase;

    public ApiPickingController(
        IMediator mediator,
        ILogger<ApiPickingController> logger,
        IConfirmOrderUseCase confirmOrderUseCase)
    {
        _mediator = mediator;
        _logger = logger;
        _confirmOrderUseCase = confirmOrderUseCase;
    }

    [HttpPost("pick")]
    [RequirePermission(Permissions.Picking)]
    public async Task<IActionResult> Pick([FromBody] ApiPickOrderDto model)
    {
        try
        {
            var command = new ShipOrderCommand(
                model.ItemSku,
                model.LocationCode,
                model.Quantity,
                model.OrderNumber,
                model.LotNumber,
                model.SerialNumber,
                model.Notes,
                CurrentUserId
            );

            var result = await _mediator.Send(command);

            if (result.IsFailure)
                return Fail(result.Error, 400);

            return Ok(new MovementResponse { MovementId = result.Value.MovementId });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error performing pick");
            return Fail(ex.Message, 500);
        }
    }

    [HttpPost("confirm-order")]
    [RequirePermission(Permissions.Picking)]
    public async Task<IActionResult> ConfirmOrder([FromBody] ConfirmOrderRequestDto request)
    {
        try
        {
            if (request == null || request.OrderId <= 0 || request.PickedItems == null)
                return Fail("Invalid request payload", 400);

            await _confirmOrderUseCase.ExecuteAsync(request, CurrentUserId);

            return Ok(new SuccessResponse { Success = true }, "Order confirmed successfully.");
        }
        catch (InvalidOperationException ex)
        {
            return Fail(ex.Message, 400);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error confirming order");
            return Fail("An error occurred confirming the order.", 500);
        }
    }
}
