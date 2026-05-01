namespace NoLimits.Models;

public class Part
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string PartNumber { get; set; } = "";
    public decimal PurchasePrice { get; set; }
    public decimal SellingPrice { get; set; }
    public int StockQuantity { get; set; }
}
