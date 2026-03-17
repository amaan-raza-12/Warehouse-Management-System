using Microsoft.Extensions.Logging;
using Wms.Domain.Entities;
using Wms.Domain.Repositories;

namespace Wms.Application.UseCases.Customers;

public record BulkCreateCustomerResult(
    int TotalProcessed,
    int TotalCreated,
    List<string> Errors
);

public interface IBulkCreateCustomersUseCase
{
    Task<BulkCreateCustomerResult> ExecuteAsync(IEnumerable<CreateCustomerDto> requests, CancellationToken cancellationToken = default);
}

public record CreateCustomerDto(
    string Name,
    string? Email,
    string? Phone,
    string? TaxId
);

public class BulkCreateCustomersUseCase : IBulkCreateCustomersUseCase
{
    private readonly ILogger<BulkCreateCustomersUseCase> _logger;
    private readonly IUnitOfWork _unitOfWork;

    public BulkCreateCustomersUseCase(IUnitOfWork unitOfWork, ILogger<BulkCreateCustomersUseCase> logger)
    {
        _unitOfWork = unitOfWork;
        _logger = logger;
    }

    public async Task<BulkCreateCustomerResult> ExecuteAsync(IEnumerable<CreateCustomerDto> requests, CancellationToken cancellationToken = default)
    {
        var requestList = requests.ToList();
        if (!requestList.Any())
            return new BulkCreateCustomerResult(0, 0, new());

        var errors = new List<string>();
        var customersToCreate = new List<Customer>();

        for (int i = 0; i < requestList.Count; i++)
        {
            var req = requestList[i];
            var rowNum = i + 1;

            if (string.IsNullOrWhiteSpace(req.Name))
            {
                errors.Add($"Row {rowNum}: Name is required.");
                continue;
            }

            var customer = new Customer(
                req.Name.Trim(),
                string.IsNullOrWhiteSpace(req.Email) ? null : req.Email.Trim(),
                string.IsNullOrWhiteSpace(req.Phone) ? null : req.Phone.Trim(),
                string.IsNullOrWhiteSpace(req.TaxId) ? null : req.TaxId.Trim()
            );

            customersToCreate.Add(customer);
        }

        if (customersToCreate.Any())
        {
            await _unitOfWork.Customers.AddRangeAsync(customersToCreate, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            _logger.LogInformation("Bulk customer creation: {Count} customers created", customersToCreate.Count);
        }

        return new BulkCreateCustomerResult(
            TotalProcessed: requestList.Count,
            TotalCreated: customersToCreate.Count,
            Errors: errors
        );
    }
}
