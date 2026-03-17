using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Wms.Application.Common.Interfaces;
using Wms.ASP.Authorization;
using Wms.Domain.Entities;
using Wms.Domain.Repositories;
using Wms.Infrastructure.Data;

namespace Wms.ASP.Controllers.Api;

public class GlobalDiscountsDto
{
    public decimal Free { get; set; }
    public decimal Silver { get; set; }
    public decimal Gold { get; set; }
    public decimal Diamond { get; set; }
}

public class ItemDiscountListItemDto
{
    public int ItemId { get; set; }
    public string ItemSku { get; set; } = string.Empty;
    public string ItemName { get; set; } = string.Empty;
    public bool IsCustom { get; set; }
    public decimal EffectiveFree { get; set; }
    public decimal EffectiveSilver { get; set; }
    public decimal EffectiveGold { get; set; }
    public decimal EffectiveDiamond { get; set; }
}

public class ItemDiscountOverrideDto
{
    public decimal Free { get; set; }
    public decimal Silver { get; set; }
    public decimal Gold { get; set; }
    public decimal Diamond { get; set; }
}

[RequirePermission(Permissions.Settings)]
public class ApiDiscountsController : ApiControllerBase
{
    private readonly WmsDbContext _db;
    private readonly ITenantProvider _tenantProvider;

    public ApiDiscountsController(WmsDbContext db, ITenantProvider tenantProvider)
    {
        _db = db;
        _tenantProvider = tenantProvider;
    }

    /// <summary>
    /// GET /api/apidiscounts/global
    /// Returns the tenant's global discount percentages.
    /// </summary>
    [HttpGet("global")]
    public async Task<IActionResult> GetGlobalDiscounts()
    {
        var tenantId = _tenantProvider.GetTenantId();
        var tenant = await _db.Tenants.AsNoTracking().FirstOrDefaultAsync(t => t.TenantId == tenantId);

        if (tenant == null) return Fail("Tenant not found", 404);

        return Ok(new GlobalDiscountsDto
        {
            Free = tenant.DiscountFree,
            Silver = tenant.DiscountSilver,
            Gold = tenant.DiscountGold,
            Diamond = tenant.DiscountDiamond
        });
    }

    /// <summary>
    /// PUT /api/apidiscounts/global
    /// Updates the tenant's global discount percentages.
    /// </summary>
    [HttpPut("global")]
    public async Task<IActionResult> UpdateGlobalDiscounts([FromBody] GlobalDiscountsDto dto)
    {
        var tenantId = _tenantProvider.GetTenantId();
        var tenant = await _db.Tenants.FirstOrDefaultAsync(t => t.TenantId == tenantId);

        if (tenant == null) return Fail("Tenant not found", 404);

        tenant.UpdateDiscounts(dto.Free, dto.Silver, dto.Gold, dto.Diamond);
        await _db.SaveChangesAsync();

        return Ok(dto, "Global discounts updated successfully.");
    }

    /// <summary>
    /// GET /api/apidiscounts/items
    /// Returns all items with their effective discounts and an 'IsCustom' tag.
    /// Supports a 'filter' query param: "all" (default), "custom", "default".
    /// Supports 'search' for SKU/Name.
    /// </summary>
    [HttpGet("items")]
    public async Task<IActionResult> GetItemDiscounts([FromQuery] string filter = "all", [FromQuery] string search = "")
    {
        var tenantId = _tenantProvider.GetTenantId();
        var tenant = await _db.Tenants.AsNoTracking().FirstOrDefaultAsync(t => t.TenantId == tenantId);
        if (tenant == null) return Fail("Tenant not found", 404);

        var query = _db.Items.AsNoTracking().Where(i => i.TenantId == tenantId);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var searchLower = search.ToLower();
            query = query.Where(i => i.Sku.ToLower().Contains(searchLower) || i.Name.ToLower().Contains(searchLower));
        }

        var items = await query.ToListAsync();
        
        var overrides = await _db.ItemTierDiscounts
            .AsNoTracking()
            .Where(d => d.TenantId == tenantId)
            .ToDictionaryAsync(d => d.ItemId);

        var resultList = new List<ItemDiscountListItemDto>();

        foreach (var item in items)
        {
            var isCustom = overrides.TryGetValue(item.Id, out var custom);

            if (filter.Equals("custom", StringComparison.OrdinalIgnoreCase) && !isCustom)
                continue;

            if (filter.Equals("default", StringComparison.OrdinalIgnoreCase) && isCustom)
                continue;

            resultList.Add(new ItemDiscountListItemDto
            {
                ItemId = item.Id,
                ItemSku = item.Sku,
                ItemName = item.Name,
                IsCustom = isCustom,
                EffectiveFree = isCustom ? custom!.DiscountFree : tenant.DiscountFree,
                EffectiveSilver = isCustom ? custom!.DiscountSilver : tenant.DiscountSilver,
                EffectiveGold = isCustom ? custom!.DiscountGold : tenant.DiscountGold,
                EffectiveDiamond = isCustom ? custom!.DiscountDiamond : tenant.DiscountDiamond
            });
        }

        return Ok(resultList);
    }

    /// <summary>
    /// PUT /api/apidiscounts/items/{itemId}
    /// Creates or updates an item-specific discount override.
    /// </summary>
    [HttpPut("items/{itemId}")]
    public async Task<IActionResult> SetItemOverride(int itemId, [FromBody] ItemDiscountOverrideDto dto)
    {
        var tenantId = _tenantProvider.GetTenantId();
        
        var item = await _db.Items.FirstOrDefaultAsync(i => i.Id == itemId && i.TenantId == tenantId);
        if (item == null) return Fail("Item not found", 404);

        var itemDiscount = await _db.ItemTierDiscounts
            .FirstOrDefaultAsync(d => d.ItemId == itemId && d.TenantId == tenantId);

        if (itemDiscount == null)
        {
            itemDiscount = new ItemTierDiscount(itemId, dto.Free, dto.Silver, dto.Gold, dto.Diamond);
            _db.ItemTierDiscounts.Add(itemDiscount);
        }
        else
        {
            itemDiscount.UpdateDiscounts(dto.Free, dto.Silver, dto.Gold, dto.Diamond);
        }

        await _db.SaveChangesAsync();
        return Ok(dto, "Item discount override saved.");
    }

    /// <summary>
    /// DELETE /api/apidiscounts/items/{itemId}
    /// Removes an item-specific override, resetting it to global defaults.
    /// </summary>
    [HttpDelete("items/{itemId}")]
    public async Task<IActionResult> DeleteItemOverride(int itemId)
    {
        var tenantId = _tenantProvider.GetTenantId();
        
        var itemDiscount = await _db.ItemTierDiscounts
            .FirstOrDefaultAsync(d => d.ItemId == itemId && d.TenantId == tenantId);

        if (itemDiscount != null)
        {
            _db.ItemTierDiscounts.Remove(itemDiscount);
            await _db.SaveChangesAsync();
        }

        return Ok(new { }, "Item discount reset to default.");
    }
}
