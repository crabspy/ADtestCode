using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NoLimits.Data;
using NoLimits.Models;
using System.Security.Claims;

namespace NoLimits.Controllers;

[ApiController]
[Route("api/customer-profile")]
[Authorize(Roles = "Customer")]
public class CustomerProfileController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly UserManager<User> _userManager;

    public CustomerProfileController(AppDbContext db, UserManager<User> userManager)
    {
        _db = db;
        _userManager = userManager;
    }

    private async Task<User> GetCurrentUser()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return await _userManager.FindByIdAsync(userId);
    }

    [HttpGet("profile")]
    public async Task<IActionResult> GetProfile()
    {
        var user = await GetCurrentUser();
        if (user.CustomerId == null) return NotFound("Customer profile not found");

        var customer = await _db.Customers
            .Include(c => c.Vehicles)
            .FirstOrDefaultAsync(c => c.Id == user.CustomerId);

        return Ok(customer);
    }

    [HttpPut("profile")]
    public async Task<IActionResult> UpdateProfile([FromBody] CustomerProfileUpdateDto dto)
    {
        var user = await GetCurrentUser();
        if (user.CustomerId == null) return NotFound("Customer profile not found");

        var customer = await _db.Customers.FindAsync(user.CustomerId);
        if (customer == null) return NotFound();

        customer.FullName = dto.FullName ?? customer.FullName;
        customer.Phone = dto.Phone ?? customer.Phone;
        customer.Address = dto.Address ?? customer.Address;

        await _db.SaveChangesAsync();
        return Ok(customer);
    }

    [HttpPost("vehicles")]
    public async Task<IActionResult> AddVehicle([FromBody] Vehicle vehicle)
    {
        var user = await GetCurrentUser();
        if (user.CustomerId == null) return NotFound("Customer profile not found");

        vehicle.CustomerId = user.CustomerId.Value;
        _db.Vehicles.Add(vehicle);
        await _db.SaveChangesAsync();

        return Ok(vehicle);
    }

    [HttpPut("vehicles/{id}")]
    public async Task<IActionResult> UpdateVehicle(int id, [FromBody] Vehicle updatedVehicle)
    {
        var user = await GetCurrentUser();
        if (user.CustomerId == null) return NotFound("Customer profile not found");

        var vehicle = await _db.Vehicles.FirstOrDefaultAsync(v => v.Id == id && v.CustomerId == user.CustomerId);
        if (vehicle == null) return NotFound();

        vehicle.VehicleNumber = updatedVehicle.VehicleNumber;
        vehicle.Make = updatedVehicle.Make;
        vehicle.Model = updatedVehicle.Model;
        vehicle.Year = updatedVehicle.Year;
        vehicle.Mileage = updatedVehicle.Mileage;

        await _db.SaveChangesAsync();
        return Ok(vehicle);
    }

    [HttpDelete("vehicles/{id}")]
    public async Task<IActionResult> DeleteVehicle(int id)
    {
        var user = await GetCurrentUser();
        if (user.CustomerId == null) return NotFound("Customer profile not found");

        var vehicle = await _db.Vehicles.FirstOrDefaultAsync(v => v.Id == id && v.CustomerId == user.CustomerId);
        if (vehicle == null) return NotFound();

        _db.Vehicles.Remove(vehicle);
        await _db.SaveChangesAsync();

        return Ok();
    }

    [HttpGet("history")]
    public async Task<IActionResult> GetHistory()
    {
        var user = await GetCurrentUser();
        if (user.CustomerId == null) return NotFound("Customer profile not found");

        var purchases = await _db.SalesInvoices
            .Where(i => i.CustomerId == user.CustomerId)
            .Include(i => i.Items)
            .OrderByDescending(i => i.InvoiceDate)
            .ToListAsync();

        var appointments = await _db.ServiceAppointments
            .Where(a => a.CustomerId == user.CustomerId)
            .Include(a => a.Vehicle)
            .OrderByDescending(a => a.AppointmentDate)
            .ToListAsync();

        var reviews = await _db.ServiceReviews
            .Where(r => r.CustomerId == user.CustomerId)
            .ToListAsync();

        return Ok(new { Purchases = purchases, Appointments = appointments, Reviews = reviews });
    }
}

public class CustomerProfileUpdateDto
{
    public string? FullName { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
}