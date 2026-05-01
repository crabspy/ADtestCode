using System.ComponentModel.DataAnnotations;

namespace NoLimits.Models;

public class ServiceReview
{
    public int Id { get; set; }
    public int CustomerId { get; set; }
    public Customer? Customer { get; set; }

    [Range(1, 5)]
    public int Rating { get; set; }

    [Required, MaxLength(800)]
    public string Comment { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
