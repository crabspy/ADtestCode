namespace NoLimits.DTOs;

public class SalesCreateDto
{
    public int CustomerId { get; set; }
    public decimal PaidAmount { get; set; }
    public List<SalesItemDto> Items { get; set; } = new();
}

public class SalesItemDto
{
    public int PartId { get; set; }
    public int Quantity { get; set; }
}
