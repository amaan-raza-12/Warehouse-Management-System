using Wms.Domain.Entities;
using Wms.Domain.Repositories;

namespace Wms.Application.UseCases.Orders;

public class CreateOrderUseCase : ICreateOrderUseCase
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly Wms.Application.Services.IDiscountService _discountService;

    public CreateOrderUseCase(IUnitOfWork unitOfWork, Wms.Application.Services.IDiscountService discountService)
    {
        _unitOfWork = unitOfWork;
        _discountService = discountService;
    }

    public async Task<Order> ExecuteAsync(int customerId, int warehouseId, string? notes, List<(string ItemSku, decimal Quantity, decimal UnitPrice, decimal Discount)> orderLines, CancellationToken cancellationToken = default)
    {
        // 1. Verify Customer exists
        var customer = await _unitOfWork.Customers.GetByIdAsync(customerId, cancellationToken);
        if (customer == null) throw new InvalidOperationException($"Customer with ID {customerId} not found.");

        // 2. Generate a unique Order Number (rudimentary generation for now)
        var orderNumber = $"ORD-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N").Substring(0, 6).ToUpper()}";

        // 3. Create the Order
        var order = new Order(orderNumber, customerId, warehouseId);
        order.SetNotes(notes);

        var customerTier = customer.DiscountTier;

        // 4. Add Order Lines
        foreach (var line in orderLines)
        {
            var item = await _unitOfWork.Items.GetBySkuAsync(line.ItemSku, cancellationToken);
            decimal discountPercent = 0m;
            
            if (item != null)
            {
                discountPercent = await _discountService.GetEffectiveDiscountAsync(item.Id, customerTier, cancellationToken);
            }

            order.AddOrderLine(line.ItemSku, line.Quantity, line.UnitPrice, line.Discount, discountPercent);
        }

        // 5. Save securely using Unit of Work transaction if we wanted to deduct stock here, 
        // but for now we just create the order in Draft status. Stock deduction happens during Pick/Ship.
        await _unitOfWork.BeginTransactionAsync(cancellationToken);
        try
        {
            await _unitOfWork.Orders.AddAsync(order, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            await _unitOfWork.CommitTransactionAsync(cancellationToken);
        }
        catch
        {
            await _unitOfWork.RollbackTransactionAsync(cancellationToken);
            throw;
        }

        return order;
    }
}
