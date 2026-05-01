namespace NoLimits.Models;

public class PurchaseItem
{
    public int Id { get; set; }
    public int PartId { get; set; }
    public Part? Part { get; set; }
    public int Quantity { get; set; }
}
