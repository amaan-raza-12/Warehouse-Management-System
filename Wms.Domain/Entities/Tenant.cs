namespace Wms.Domain.Entities;

public enum TenantTier
{
    Free = 0,
    Silver = 1,
    Gold = 2,
    Diamond = 3
}

public class Tenant : Common.Entity
{
    public string Name { get; private set; }
    public TenantTier Tier { get; private set; }
    public decimal DiscountFree { get; private set; }
    public decimal DiscountSilver { get; private set; }
    public decimal DiscountGold { get; private set; }
    public decimal DiscountDiamond { get; private set; }
    public Guid OwnerId { get; private set; }

    private Tenant() { } // EF Core

    public Tenant(string name, TenantTier tier, Guid ownerId)
    {
        Name = name;
        Tier = tier;
        OwnerId = ownerId;
        SetDefaultDiscounts();
    }

    private void SetDefaultDiscounts()
    {
        DiscountFree = 0m;
        DiscountSilver = 5m;
        DiscountGold = 10m;
        DiscountDiamond = 20m;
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

    public void UpdateTier(TenantTier newTier)
    {
        Tier = newTier;
        SetUpdatedAt();
    }
}
