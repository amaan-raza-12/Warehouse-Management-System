// Wms.Application/UseCases/Items/GetItemsUseCase.cs

using Microsoft.Extensions.Logging;
using Wms.Application.Common;
using Wms.Application.DTOs;
using Wms.Domain.Entities;
using Wms.Domain.Repositories;
using Wms.Domain.ValueObjects;
using Microsoft.Extensions.Caching.Distributed;
using System.Text.Json;
using Wms.Application.Common.Interfaces;

namespace Wms.Application.UseCases.Items;

public interface IGetItemsUseCase
{
    Task<Result<IEnumerable<ItemDto>>> ExecuteAsync(string? searchTerm = null,
        CancellationToken cancellationToken = default);

    Task<Result<ItemDto>> GetByIdAsync(int id, CancellationToken cancellationToken = default);
    Task<Result<ItemDto>> GetBySkuAsync(string sku, CancellationToken cancellationToken = default);
    Task<Result<ItemDto>> GetByBarcodeAsync(string barcode, CancellationToken cancellationToken = default);
}

public class GetItemsUseCase : IGetItemsUseCase
{
    private readonly ILogger<GetItemsUseCase> _logger;
    private readonly IUnitOfWork _unitOfWork;
    private readonly IDistributedCache _cache;
    private readonly ITenantProvider _tenantProvider;

    public GetItemsUseCase(IUnitOfWork unitOfWork, ILogger<GetItemsUseCase> logger, IDistributedCache cache, ITenantProvider tenantProvider)
    {
        _unitOfWork = unitOfWork;
        _logger = logger;
        _cache = cache;
        _tenantProvider = tenantProvider;
    }

    public async Task<Result<IEnumerable<ItemDto>>> ExecuteAsync(string? searchTerm = null,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var items = string.IsNullOrWhiteSpace(searchTerm)
                ? await _unitOfWork.Items.GetAllAsync(cancellationToken)
                : await _unitOfWork.Items.SearchAsync(searchTerm, cancellationToken);

            var itemDtos = items.Select(ItemMapper.MapToDto).ToList();
            return Result.Success((IEnumerable<ItemDto>)itemDtos);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving items");
            return Result.Failure<IEnumerable<ItemDto>>($"Error retrieving items: {ex.Message}");
        }
    }

    public async Task<Result<ItemDto>> GetByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        try
        {
            var item = await _unitOfWork.Items.GetByIdAsync(id, cancellationToken);
            if (item == null)
                return Result.Failure<ItemDto>($"Item with ID {id} not found");

            return Result.Success(ItemMapper.MapToDto(item));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving item {ItemId}", id);
            return Result.Failure<ItemDto>($"Error retrieving item: {ex.Message}");
        }
    }

    public async Task<Result<ItemDto>> GetBySkuAsync(string sku, CancellationToken cancellationToken = default)
    {
        try
        {
            var item = await _unitOfWork.Items.GetBySkuAsync(sku, cancellationToken);
            if (item == null)
                return Result.Failure<ItemDto>($"Item with SKU '{sku}' not found");

            return Result.Success(ItemMapper.MapToDto(item));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving item {ItemSku}", sku);
            return Result.Failure<ItemDto>($"Error retrieving item: {ex.Message}");
        }
    }

    public async Task<Result<ItemDto>> GetByBarcodeAsync(string barcode, CancellationToken cancellationToken = default)
    {
        try
        {
            var item = await _unitOfWork.Items.GetByBarcodeAsync(new Barcode(barcode), cancellationToken);
            if (item == null)
                return Result.Failure<ItemDto>($"Item with barcode '{barcode}' not found");

            return Result.Success(ItemMapper.MapToDto(item));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving item by barcode {Barcode}", barcode);
            return Result.Failure<ItemDto>($"Error retrieving item: {ex.Message}");
        }
    }
}