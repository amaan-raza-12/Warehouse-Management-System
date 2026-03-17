namespace Wms.Application.UseCases.Picking;

public interface IConfirmOrderUseCase
{
    Task ExecuteAsync(ConfirmOrderRequestDto request, string userId, CancellationToken cancellationToken = default);
}
