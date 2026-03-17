using Wms.Domain.Common;

namespace Wms.Domain.Entities;

/// <summary>
/// Vehicle fitment information (Section 3, Fields 9–15).
/// One item can fit multiple Make/Model/Year combos.
/// This is the most critical section for customer discovery.
/// </summary>
public class VehicleFitment : Entity
{
    public int ItemId { get; private set; }
    public string Make { get; private set; }       // e.g. "Ford"
    public string Model { get; private set; }      // e.g. "F-150"
    public int YearFrom { get; private set; }       // e.g. 2021
    public int YearTo { get; private set; }         // e.g. 2024
    public string? Trim { get; private set; }       // e.g. "XLT, Lariat" (optional)
    public string? Positions { get; private set; }  // JSON array e.g. ["Front","LH"]
    public string? AlsoFits { get; private set; }   // Free text cross-fit note

    // Navigation
    public Item Item { get; private set; } = null!;

    private VehicleFitment() { } // EF Core

    public VehicleFitment(int itemId, string make, string model, int yearFrom, int yearTo,
        string? trim = null, string? positions = null, string? alsoFits = null)
    {
        if (string.IsNullOrWhiteSpace(make))
            throw new ArgumentException("Make is required", nameof(make));
        if (string.IsNullOrWhiteSpace(model))
            throw new ArgumentException("Model is required", nameof(model));
        if (yearFrom < 1900 || yearFrom > 2100)
            throw new ArgumentException("Year From must be a valid 4-digit year", nameof(yearFrom));
        if (yearTo < yearFrom)
            throw new ArgumentException("Year To cannot be before Year From", nameof(yearTo));

        ItemId = itemId;
        Make = make.Trim();
        Model = model.Trim();
        YearFrom = yearFrom;
        YearTo = yearTo;
        Trim = trim?.Trim();
        Positions = positions?.Trim();
        AlsoFits = alsoFits?.Trim();
    }

    public void Update(string make, string model, int yearFrom, int yearTo,
        string? trim, string? positions, string? alsoFits)
    {
        if (string.IsNullOrWhiteSpace(make))
            throw new ArgumentException("Make is required", nameof(make));
        if (string.IsNullOrWhiteSpace(model))
            throw new ArgumentException("Model is required", nameof(model));
        if (yearFrom < 1900 || yearFrom > 2100)
            throw new ArgumentException("Year From must be a valid 4-digit year", nameof(yearFrom));
        if (yearTo < yearFrom)
            throw new ArgumentException("Year To cannot be before Year From", nameof(yearTo));

        Make = make.Trim();
        Model = model.Trim();
        YearFrom = yearFrom;
        YearTo = yearTo;
        Trim = trim?.Trim();
        Positions = positions?.Trim();
        AlsoFits = alsoFits?.Trim();
        SetUpdatedAt();
    }
}
