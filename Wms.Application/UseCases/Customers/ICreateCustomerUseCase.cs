using Wms.Domain.Entities;

namespace Wms.Application.UseCases.Customers;

public interface ICreateCustomerUseCase
{
    Task<Customer> ExecuteAsync(string name, string? email, string? phone, string? taxId, TenantTier discountTier = TenantTier.Free, CancellationToken cancellationToken = default);
}
