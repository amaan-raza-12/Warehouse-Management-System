using Wms.Domain.Common;

namespace Wms.Domain.Entities;

public class Supplier : Entity
{
    public string Name { get; private set; }
    public string? ContactInfo { get; private set; }

    private readonly List<Item> _items = new();
    public IReadOnlyCollection<Item> Items => _items.AsReadOnly();

    private Supplier() { } // EF Core

    public Supplier(string name, string? contactInfo = null)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Supplier name is required", nameof(name));

        Name = name.Trim();
        ContactInfo = contactInfo?.Trim();
    }

    public void UpdateDetails(string name, string? contactInfo)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Supplier name is required", nameof(name));

        Name = name.Trim();
        ContactInfo = contactInfo?.Trim();
        SetUpdatedAt();
    }
}
