using Microsoft.AspNetCore.Mvc;
using Wms.Application.UseCases.Customers;
using Wms.Domain.Entities;
using Wms.Domain.Repositories;

namespace Wms.ASP.Controllers.Api;

/// <summary>
/// Headless API for Customer selection and management.
/// </summary>
public class ApiCreateCustomerDto
{
    public string Name { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? TaxId { get; set; }
    public string Tier { get; set; } = "Free";
}

public class BulkCreateCustomersApiRequest
{
    public List<ApiCreateCustomerDto> Customers { get; set; } = new();
}

public class BulkCreateCustomersApiResponse
{
    public int TotalProcessed { get; set; }
    public int TotalCreated { get; set; }
    public List<string> Errors { get; set; } = new();
}

public class ApiCustomersController : ApiControllerBase
{
    private readonly IGetCustomersUseCase _getCustomersUseCase;
    private readonly ICreateCustomerUseCase _createCustomerUseCase;
    private readonly IBulkCreateCustomersUseCase _bulkCreateCustomersUseCase;
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<ApiCustomersController> _logger;

    public ApiCustomersController(
        IGetCustomersUseCase getCustomersUseCase,
        ICreateCustomerUseCase createCustomerUseCase,
        IBulkCreateCustomersUseCase bulkCreateCustomersUseCase,
        IUnitOfWork unitOfWork,
        ILogger<ApiCustomersController> logger)
    {
        _getCustomersUseCase = getCustomersUseCase;
        _createCustomerUseCase = createCustomerUseCase;
        _bulkCreateCustomersUseCase = bulkCreateCustomersUseCase;
        _unitOfWork = unitOfWork;
        _logger = logger;
    }

    /// <summary>
    /// GET /api/apicustomers
    /// Returns all customers for the current tenant.
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        try
        {
            var customers = await _getCustomersUseCase.ExecuteAsync();
            
            var dto = customers.Select(c => new
            {
                c.Id,
                c.Name,
                c.Email,
                c.Phone,
                c.TaxId,
                Tier = c.DiscountTier.ToString(),
                Address = c.AddressLine1
            });

            return Ok(dto);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting customers");
            return Fail(ex.Message, 500);
        }
    }

    /// <summary>
    /// POST /api/apicustomers
    /// Creates a new customer.
    /// </summary>
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] ApiCreateCustomerDto model)
    {
        try
        {
            if (!Enum.TryParse<TenantTier>(model.Tier, true, out var tier))
            {
                tier = TenantTier.Free;
            }

            var customer = await _createCustomerUseCase.ExecuteAsync(
                model.Name,
                model.Email,
                model.Phone,
                model.TaxId,
                tier
            );

            return Ok(customer);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating customer");
            return Fail(ex.Message, 500);
        }
    }

    /// <summary>
    /// POST /api/apicustomers/bulk
    /// Creates multiple customers from a CSV import.
    /// </summary>
    [HttpPost("bulk")]
    public async Task<IActionResult> BulkCreate([FromBody] BulkCreateCustomersApiRequest request)
    {
        try
        {
            if (request.Customers == null || !request.Customers.Any())
                return Fail("No customers provided for bulk import.");

            var dtos = request.Customers.Select(c => new CreateCustomerDto(
                c.Name,
                c.Email,
                c.Phone,
                c.TaxId
            )).ToList();

            var result = await _bulkCreateCustomersUseCase.ExecuteAsync(dtos);

            return Ok(new BulkCreateCustomersApiResponse
            {
                TotalProcessed = result.TotalProcessed,
                TotalCreated = result.TotalCreated,
                Errors = result.Errors
            }, $"{result.TotalCreated} customers created successfully.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error bulk creating customers");
            return Fail(ex.Message, 500);
        }
    }

    /// <summary>
    /// GET /api/apicustomers/{id}
    /// Returns a single customer.
    /// </summary>
    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        try
        {
            var customer = await _getCustomersUseCase.GetByIdAsync(id);
            if (customer == null)
                return Fail("Customer not found.", 404);

            return Ok(customer);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting customer {Id}", id);
            return Fail(ex.Message, 500);
        }
    }

    /// <summary>
    /// PATCH /api/apicustomers/{id}/tier
    /// Updates a customer's specific discount tier.
    /// </summary>
    [HttpPatch("{id}/tier")]
    public async Task<IActionResult> UpdateTier(int id, [FromBody] string tierName)
    {
        try
        {
            if (!Enum.TryParse<TenantTier>(tierName, true, out var tier))
            {
                return Fail($"Invalid tier name '{tierName}'.", 400);
            }

            // Using UnitOfWork to save the update
            var customer = await _unitOfWork.Customers.GetByIdAsync(id);
            if (customer == null)
                return Fail("Customer not found.", 404);

            customer.SetDiscountTier(tier);
            await _unitOfWork.SaveChangesAsync();

            return Ok(new { customer.Id, Tier = customer.DiscountTier.ToString() }, "Tier updated");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating customer {Id} tier", id);
            return Fail(ex.Message, 500);
        }
    }

    /// <summary>
    /// POST /api/apicustomers/{id}/enable-portal
    /// Admin enables client portal access with an initial password.
    /// </summary>
    [HttpPost("{id}/enable-portal")]
    public async Task<IActionResult> EnablePortal(int id, [FromBody] EnablePortalRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Password) || request.Password.Length < 8)
                return Fail("Password must be at least 8 characters.", 400);

            var customer = await _unitOfWork.Customers.GetByIdAsync(id);
            if (customer == null)
                return Fail("Customer not found.", 404);

            if (string.IsNullOrWhiteSpace(customer.Email))
                return Fail("Customer must have an email address before enabling portal access.", 400);

            var hash = BCrypt.Net.BCrypt.HashPassword(request.Password);
            customer.EnablePortalAccess(hash);
            await _unitOfWork.SaveChangesAsync();

            return Ok(new { customer.Id, IsPortalEnabled = true }, "Portal access enabled.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error enabling portal for customer {Id}", id);
            return Fail(ex.Message, 500);
        }
    }

    /// <summary>
    /// POST /api/apicustomers/{id}/disable-portal
    /// Admin disables client portal access.
    /// </summary>
    [HttpPost("{id}/disable-portal")]
    public async Task<IActionResult> DisablePortal(int id)
    {
        try
        {
            var customer = await _unitOfWork.Customers.GetByIdAsync(id);
            if (customer == null)
                return Fail("Customer not found.", 404);

            customer.DisablePortalAccess();
            await _unitOfWork.SaveChangesAsync();

            return Ok(new { customer.Id, IsPortalEnabled = false }, "Portal access disabled.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error disabling portal for customer {Id}", id);
            return Fail(ex.Message, 500);
        }
    }

    /// <summary>
    /// POST /api/apicustomers/{id}/reset-portal-password
    /// Admin resets a client's portal password.
    /// </summary>
    [HttpPost("{id}/reset-portal-password")]
    public async Task<IActionResult> ResetPortalPassword(int id, [FromBody] EnablePortalRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Password) || request.Password.Length < 8)
                return Fail("Password must be at least 8 characters.", 400);

            var customer = await _unitOfWork.Customers.GetByIdAsync(id);
            if (customer == null)
                return Fail("Customer not found.", 404);

            if (!customer.IsPortalEnabled)
                return Fail("Portal access is not enabled for this customer.", 400);

            var hash = BCrypt.Net.BCrypt.HashPassword(request.Password);
            customer.UpdatePassword(hash);
            await _unitOfWork.SaveChangesAsync();

            return Ok(new { customer.Id }, "Portal password reset.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error resetting portal password for customer {Id}", id);
            return Fail(ex.Message, 500);
        }
    }
}

public class EnablePortalRequest
{
    public string Password { get; set; } = string.Empty;
}
