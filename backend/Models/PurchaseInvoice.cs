namespace NoLimits.Models;

public class PurchaseInvoice
{
    public int Id { get; set; }
    public int VendorId { get; set; }
    public Vendor? Vendor { get; set; }
    public DateTime Date { get; set; } = DateTime.Now;
    public List<PurchaseItem> Items { get; set; } = new();
}
