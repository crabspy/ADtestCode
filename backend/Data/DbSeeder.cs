using Microsoft.AspNetCore.Identity;
using NoLimits.Models;

namespace NoLimits.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(
        AppDbContext db,
        UserManager<AppUser> userManager,
        RoleManager<IdentityRole> roleManager)
    {
        // Seed roles
        string[] roles = { "Admin", "Staff", "Customer" };
        foreach (var role in roles)
        {
            if (!await roleManager.RoleExistsAsync(role))
                await roleManager.CreateAsync(new IdentityRole(role));
        }

        // Seed default admin user
        var adminEmail = "admin@nolimits.com";
        if (await userManager.FindByEmailAsync(adminEmail) == null)
        {
            var admin = new AppUser
            {
                UserName = adminEmail,
                Email = adminEmail,
                FullName = "System Admin",
                EmailConfirmed = true
            };
            await userManager.CreateAsync(admin, "admin123");
            await userManager.AddToRoleAsync(admin, "Admin");
        }

        // Seed sample customers (original data)
        if (db.Customers.Any()) return;

        var customer1 = new Customer
        {
            FullName = "Kabir Sample Customer",
            Phone = "9800000001",
            Email = "kabir.customer@example.com",
            Address = "Kathmandu",
            Vehicles = new List<Vehicle>
            {
                new Vehicle { VehicleNumber = "BA-01-PA-1234", Make = "Toyota", Model = "Corolla", Year = 2018, Mileage = 55000 }
            }
        };
        var customer2 = new Customer
        {
            FullName = "Regular Customer",
            Phone = "9800000002",
            Email = "regular@example.com",
            Address = "Lalitpur",
            Vehicles = new List<Vehicle>
            {
                new Vehicle { VehicleNumber = "BA-02-PA-2222", Make = "Honda", Model = "Civic", Year = 2020, Mileage = 35000 }
            }
        };

        db.Customers.AddRange(customer1, customer2);
        db.SaveChanges();

        db.SalesInvoices.AddRange(
            new SalesInvoice { CustomerId = customer1.Id, TotalAmount = 7200, PaidAmount = 5000, Items = new List<SalesInvoiceItem> { new() { PartName = "Brake Pad", Quantity = 2, UnitPrice = 3600 } } },
            new SalesInvoice { CustomerId = customer2.Id, TotalAmount = 11000, PaidAmount = 11000, Items = new List<SalesInvoiceItem> { new() { PartName = "Battery", Quantity = 1, UnitPrice = 11000 } } },
            new SalesInvoice { CustomerId = customer2.Id, TotalAmount = 2500, PaidAmount = 2500, Items = new List<SalesInvoiceItem> { new() { PartName = "Oil Filter", Quantity = 1, UnitPrice = 2500 } } }
        );

        db.ServiceAppointments.Add(new ServiceAppointment
        {
            CustomerId = customer1.Id,
            VehicleId = customer1.Vehicles.First().Id,
            AppointmentDate = DateTime.UtcNow.AddDays(2),
            ServiceReason = "Engine checkup",
            Status = "Pending"
        });

        db.PartRequests.Add(new PartRequest { CustomerId = customer1.Id, PartName = "Rare Headlight", Notes = "Need original part" });
        db.ServiceReviews.Add(new ServiceReview { CustomerId = customer2.Id, Rating = 5, Comment = "Fast and helpful service." });

        db.SaveChanges();
    }
}