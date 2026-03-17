namespace Wms.ASP.Models;

public class SettingsViewModel
{
    public string TaxRate { get; set; } = "7.0";
    public string GlobalDiscountEnabled { get; set; } = "false";
    
    // In a real app we'd map all Settings to a dictionary or specific DTOs
    public Dictionary<string, string> TierDiscounts { get; set; } = new();
}
