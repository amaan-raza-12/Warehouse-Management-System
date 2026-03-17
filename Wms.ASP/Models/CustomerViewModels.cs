namespace Wms.ASP.Models;

public class CustomerListViewModel
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? TaxId { get; set; }
    public string Tier { get; set; } = "Free";
}

public class CreateCustomerViewModel
{
    public string Name { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? TaxId { get; set; }
    public string Tier { get; set; } = "Free";
}
