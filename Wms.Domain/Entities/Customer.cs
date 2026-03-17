using Wms.Domain.Common;

namespace Wms.Domain.Entities;

public class Customer : Entity
{
    public string Name { get; private set; }
    public string? Email { get; private set; }
    public string? Phone { get; private set; }
    public string? TaxId { get; private set; } // For EIN
    public TenantTier DiscountTier { get; private set; } = TenantTier.Free;
    
    // Client Portal Auth
    public string? PasswordHash { get; private set; }
    public bool IsPortalEnabled { get; private set; } = false;
    
    // Simple address implementation
    public string? AddressLine1 { get; private set; }
    public string? City { get; private set; }
    public string? State { get; private set; }
    public string? ZipCode { get; private set; }
    public string? Country { get; private set; }

    // Navigation property
    private readonly List<Order> _orders = new();
    public IReadOnlyCollection<Order> Orders => _orders.AsReadOnly();

    private Customer() { } // EF Core

    public Customer(string name, string? email = null, string? phone = null, string? taxId = null, TenantTier discountTier = TenantTier.Free)
    {
        Name = name;
        Email = email;
        Phone = phone;
        TaxId = taxId;
        DiscountTier = discountTier;
    }

    public void UpdateContactInfo(string name, string? email, string? phone)
    {
        Name = name;
        Email = email;
        Phone = phone;
        SetUpdatedAt();
    }

    public void SetTaxId(string taxId)
    {
        TaxId = taxId;
        SetUpdatedAt();
    }

    public void SetDiscountTier(TenantTier tier)
    {
        DiscountTier = tier;
        SetUpdatedAt();
    }

    public void EnablePortalAccess(string passwordHash)
    {
        PasswordHash = passwordHash;
        IsPortalEnabled = true;
        SetUpdatedAt();
    }

    public void DisablePortalAccess()
    {
        PasswordHash = null;
        IsPortalEnabled = false;
        SetUpdatedAt();
    }

    public void UpdatePassword(string passwordHash)
    {
        PasswordHash = passwordHash;
        SetUpdatedAt();
    }

    public void UpdateAddress(string? addressLine1, string? city, string? state, string? zipCode, string? country)
    {
        AddressLine1 = addressLine1;
        City = city;
        State = state;
        ZipCode = zipCode;
        Country = country;
        SetUpdatedAt();
    }
}
