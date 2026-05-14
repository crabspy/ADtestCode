using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Identity;

namespace NoLimits.Models;

public enum UserRole
{
    Admin,
    Staff,
    Customer
}

public class User : IdentityUser
{
    [Required]
    public UserRole Role { get; set; }

    public int? CustomerId { get; set; }
    public Customer? Customer { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
