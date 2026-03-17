using Wms.Domain.Entities;
using Wms.Domain.Repositories;

namespace Wms.Application.UseCases.Customers;

public class GetCustomersUseCase : IGetCustomersUseCase
{
    private readonly IUnitOfWork _unitOfWork;

    public GetCustomersUseCase(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<IEnumerable<Customer>> ExecuteAsync(CancellationToken cancellationToken = default)
    {
        return await _unitOfWork.Customers.GetAllAsync(cancellationToken);
    }

    public async Task<Customer?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        return await _unitOfWork.Customers.GetByIdAsync(id, cancellationToken);
    }

    public async Task<IEnumerable<Customer>> SearchAsync(string query, CancellationToken cancellationToken = default)
    {
        return await _unitOfWork.Customers.SearchAsync(query, cancellationToken);
    }
}
