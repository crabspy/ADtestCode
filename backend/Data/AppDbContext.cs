using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using NoLimits.Models;

namespace NoLimits.Data;

public class AppDbContext : IdentityDbContext<AppUser>
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Vehicle> Vehicles => Set<Vehicle>();
    public DbSet<SalesInvoice> SalesInvoices => Set<SalesInvoice>();
    public DbSet<SalesInvoiceItem> SalesInvoiceItems => Set<SalesInvoiceItem>();
    public DbSet<ServiceAppointment> ServiceAppointments => Set<ServiceAppointment>();
    public DbSet<PartRequest> PartRequests => Set<PartRequest>();
    public DbSet<ServiceReview> ServiceReviews => Set<ServiceReview>();
    public DbSet<Part> Parts { get; set; }
    public DbSet<Vendor> Vendors { get; set; }
    public DbSet<PurchaseInvoice> PurchaseInvoices { get; set; }
    public DbSet<PurchaseItem> PurchaseItems { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder); // required for Identity tables

        modelBuilder.Entity<Customer>()
            .HasIndex(c => c.Phone);

        modelBuilder.Entity<Vehicle>()
            .HasIndex(v => v.VehicleNumber)
            .IsUnique();

        modelBuilder.Entity<SalesInvoice>()
            .Property(i => i.Subtotal).HasColumnType("numeric(12,2)");
        modelBuilder.Entity<SalesInvoice>()
            .Property(i => i.DiscountAmount).HasColumnType("numeric(12,2)");
        modelBuilder.Entity<SalesInvoice>()
            .Property(i => i.TotalAmount).HasColumnType("numeric(12,2)");
        modelBuilder.Entity<SalesInvoice>()
            .Property(i => i.PaidAmount).HasColumnType("numeric(12,2)");

        modelBuilder.Entity<SalesInvoiceItem>()
            .Property(i => i.UnitPrice).HasColumnType("numeric(12,2)");

        // AppUser -> Customer link
        modelBuilder.Entity<AppUser>()
            .HasOne(u => u.Customer)
            .WithOne()
            .HasForeignKey<AppUser>(u => u.CustomerId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}