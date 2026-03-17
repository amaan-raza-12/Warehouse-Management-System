using Wms.Domain.Entities;
using Wms.Domain.Repositories;

namespace Wms.Application.UseCases.Orders;

public class GetOrdersUseCase : IGetOrdersUseCase
{
    private readonly IUnitOfWork _unitOfWork;

    public GetOrdersUseCase(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<Order?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        return await _unitOfWork.Orders.GetByIdAsync(id, cancellationToken);
    }

    public async Task<IEnumerable<Order>> GetAllAsync(int page = 1, int pageSize = 50, CancellationToken cancellationToken = default)
    {
        return await _unitOfWork.Orders.GetAllAsync(page, pageSize, cancellationToken);
    }

    public async Task<IEnumerable<Order>> GetPendingAsync(int page = 1, int pageSize = 50, CancellationToken cancellationToken = default)
    {
        return await _unitOfWork.Orders.GetPendingAsync(page, pageSize, cancellationToken);
    }

    public async Task<IEnumerable<Order>> GetByCustomerIdAsync(int customerId, CancellationToken cancellationToken = default)
    {
        return await _unitOfWork.Orders.GetByCustomerIdAsync(customerId, cancellationToken);
    }
}
