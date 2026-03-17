using MediatR;
using Microsoft.AspNetCore.Mvc;
using Wms.Application.DTOs;
using Wms.Application.UseCases.Receiving;
using Wms.ASP.Authorization;

namespace Wms.ASP.Controllers.Api;

public class ApiReceiveItemModel
{
    public string ItemSku { get; set; } = string.Empty;
    public string LocationCode { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public string? LotNumber { get; set; }
    public string? SerialNumber { get; set; }
    public string? ReferenceNumber { get; set; }
    public string? Notes { get; set; }
}

public class ApiPutawayModel
{
    public string ItemSku { get; set; } = string.Empty;
    public string FromLocationCode { get; set; } = string.Empty;
    public string ToLocationCode { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public string? LotNumber { get; set; }
    public string? SerialNumber { get; set; }
    public string? Notes { get; set; }
}

public class ApiReceivingController : ApiControllerBase
{
    private const string CurrentUserId = "API_USER";
    private readonly IMediator _mediator;
    private readonly IPutawayUseCase _putawayUseCase;
    private readonly ILogger<ApiReceivingController> _logger;

    public ApiReceivingController(
        IMediator mediator,
        IPutawayUseCase putawayUseCase,
        ILogger<ApiReceivingController> logger)
    {
        _mediator = mediator;
        _putawayUseCase = putawayUseCase;
        _logger = logger;
    }

    [HttpPost("receive")]
    [RequirePermission(Permissions.Receiving)]
    public async Task<IActionResult> Receive([FromBody] ApiReceiveItemModel model)
    {
        try
        {
            var command = new ReceiveItemsCommand(
                model.ItemSku,
                model.LocationCode,
                model.Quantity,
                model.LotNumber,
                model.SerialNumber,
                model.ReferenceNumber,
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
            _logger.LogError(ex, "Error receiving item");
            return Fail(ex.Message, 500);
        }
    }

    [HttpPost("putaway")]
    [RequirePermission(Permissions.Receiving)]
    public async Task<IActionResult> Putaway([FromBody] ApiPutawayModel model)
    {
        try
        {
            var request = new PutawayDto(
                model.ItemSku,
                model.FromLocationCode,
                model.ToLocationCode,
                model.Quantity,
                model.LotNumber,
                model.SerialNumber,
                model.Notes
            );

            var result = await _putawayUseCase.ExecuteAsync(request, CurrentUserId);

            if (result.IsFailure)
                return Fail(result.Error, 400);

            return Ok(new MovementResponse { MovementId = result.Value.MovementId });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error performing putaway");
            return Fail(ex.Message, 500);
        }
    }

    [HttpPost("batch")]
    [RequirePermission(Permissions.Receiving)]
    public async Task<IActionResult> ReceiveBatch([FromBody] List<ReceiveBatchItemDto> items)
    {
        try
        {
            var command = new ReceiveBatchCommand(items, CurrentUserId);
            var result = await _mediator.Send(command);

            if (result.IsFailure)
                return Fail(result.Error, 400);

            return Ok(result.Value); // List of ReceiptResultDto
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error processing batch receive");
            return Fail(ex.Message, 500);
        }
    }
}
