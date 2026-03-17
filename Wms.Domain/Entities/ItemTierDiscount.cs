using Wms.Domain.Common;

namespace Wms.Domain.Entities;

public class ItemTierDiscount : Entity
{
    public int ItemId { get; private set; }
    public decimal DiscountFree { get; private set; }
    public decimal DiscountSilver { get; private set; }
    public decimal DiscountGold { get; private set; }
    public decimal DiscountDiamond { get; private set; }
    
    // Navigation
    public Item Item { get; private set; } = null!;

    private ItemTierDiscount() { } // EF Core

    public ItemTierDiscount(int itemId, decimal discountFree, decimal discountSilver, decimal discountGold, decimal discountDiamond)
    {
        ItemId = itemId;
        DiscountFree = discountFree;
        DiscountSilver = discountSilver;
        DiscountGold = discountGold;
        DiscountDiamond = discountDiamond;
    }

    public void UpdateDiscounts(decimal free, decimal silver, decimal gold, decimal diamond)
    {
        DiscountFree = free;
        DiscountSilver = silver;
        DiscountGold = gold;
        DiscountDiamond = diamond;
        SetUpdatedAt();
    }

    public decimal GetDiscountForTier(TenantTier tier) => tier switch
    {
        TenantTier.Diamond => DiscountDiamond,
        TenantTier.Gold => DiscountGold,
        TenantTier.Silver => DiscountSilver,
        _ => DiscountFree
    };
}
