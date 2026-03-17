using Wms.Domain.Entities;

namespace Wms.Application.UseCases.Customers;

public interface IGetCustomersUseCase
{
    Task<IEnumerable<Customer>> ExecuteAsync(CancellationToken cancellationToken = default);
    Task<Customer?> GetByIdAsync(int id, CancellationToken cancellationToken = default);
    Task<IEnumerable<Customer>> SearchAsync(string query, CancellationToken cancellationToken = default);
}
