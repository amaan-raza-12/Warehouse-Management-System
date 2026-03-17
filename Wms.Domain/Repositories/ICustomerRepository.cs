using Wms.Domain.Entities;

namespace Wms.Domain.Repositories;

public interface ICustomerRepository
{
    Task<Customer?> GetByIdAsync(int id, CancellationToken cancellationToken = default);
    Task<IEnumerable<Customer>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<IEnumerable<Customer>> SearchAsync(string query, CancellationToken cancellationToken = default);
    Task AddAsync(Customer customer, CancellationToken cancellationToken = default);
    Task AddRangeAsync(IEnumerable<Customer> customers, CancellationToken cancellationToken = default);
    void Update(Customer customer);
    void Delete(Customer customer);
}
