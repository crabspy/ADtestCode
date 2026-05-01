using System.ComponentModel.DataAnnotations;

namespace NoLimits.Models;

public class Vehicle
{
    public int Id { get; set; }
    public int CustomerId { get; set; }
    public Customer? Customer { get; set; }

    [Required, MaxLength(40)]
    public string VehicleNumber { get; set; } = string.Empty;

    [Required, MaxLength(80)]
    public string Make { get; set; } = string.Empty;

    [Required, MaxLength(80)]
    public string Model { get; set; } = string.Empty;

    public int Year { get; set; }
    public int Mileage { get; set; }
}
