using Microsoft.EntityFrameworkCore;
using Wms.Domain.Repositories;
using Wms.Domain.Entities;

namespace Wms.Infrastructure.Data.Repositories;

public class CustomerRepository : ICustomerRepository
{
    private readonly WmsDbContext _context;

    public CustomerRepository(WmsDbContext context)
    {
        _context = context;
    }

    public async Task<Customer?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        return await _context.Customers
            .Include(c => c.Orders)
            .FirstOrDefaultAsync(c => c.Id == id, cancellationToken);
    }

    public async Task<IEnumerable<Customer>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        return await _context.Customers
            .AsNoTracking()
            .OrderBy(c => c.Name)
            .ToListAsync(cancellationToken);
    }

    public async Task<IEnumerable<Customer>> SearchAsync(string query, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(query))
            return await GetAllAsync(cancellationToken);

        var searchTerm = query.ToLower();
        return await _context.Customers
            .AsNoTracking()
            .Where(c => c.Name.ToLower().Contains(searchTerm) || 
                        (c.Email != null && c.Email.ToLower().Contains(searchTerm)) ||
                        (c.Phone != null && c.Phone.Contains(searchTerm)))
            .OrderBy(c => c.Name)
            .ToListAsync(cancellationToken);
    }

    public async Task AddAsync(Customer customer, CancellationToken cancellationToken = default)
    {
        await _context.Customers.AddAsync(customer, cancellationToken);
    }

    public async Task AddRangeAsync(IEnumerable<Customer> customers, CancellationToken cancellationToken = default)
    {
        await _context.Customers.AddRangeAsync(customers, cancellationToken);
    }

    public void Update(Customer customer)
    {
        _context.Customers.Update(customer);
    }

    public void Delete(Customer customer)
    {
        _context.Customers.Remove(customer);
    }
}
