namespace NoLimits.DTOs;

public class PartRequestCreateDto
{
    public int CustomerId { get; set; }
    public string PartName { get; set; } = string.Empty;
    public string? Notes { get; set; }
}
