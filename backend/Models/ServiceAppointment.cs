using System.ComponentModel.DataAnnotations;

namespace NoLimits.Models;

public class ServiceAppointment
{
    public int Id { get; set; }
    public int CustomerId { get; set; }
    public Customer? Customer { get; set; }
    public int? VehicleId { get; set; }
    public Vehicle? Vehicle { get; set; }

    public DateTime AppointmentDate { get; set; }

    [Required, MaxLength(250)]
    public string ServiceReason { get; set; } = string.Empty;

    [MaxLength(30)]
    public string Status { get; set; } = "Pending";
}
