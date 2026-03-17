// Wms.Infrastructure/Data/WmsDbContext.cs

using Microsoft.EntityFrameworkCore;
using Wms.Domain.Common;
using Wms.Domain.Entities;
using Wms.Infrastructure.Data.Configurations;

using Wms.Application.Common.Interfaces;

namespace Wms.Infrastructure.Data;

public class WmsDbContext : DbContext
{
    private readonly ITenantProvider? _tenantProvider;

    public WmsDbContext(DbContextOptions<WmsDbContext> options, ITenantProvider? tenantProvider = null) : base(options)
    {
        _tenantProvider = tenantProvider;
    }

    public DbSet<Item> Items => Set<Item>();
    public DbSet<Warehouse> Warehouses => Set<Warehouse>();
    public DbSet<Location> Locations => Set<Location>();
    public DbSet<Lot> Lots => Set<Lot>();
    public DbSet<Stock> Stock => Set<Stock>();
    public DbSet<Movement> Movements => Set<Movement>();
    
    // SaaS Multi-Tenancy
    public DbSet<Tenant> Tenants => Set<Tenant>();
    public DbSet<ItemTierDiscount> ItemTierDiscounts => Set<ItemTierDiscount>();
    public DbSet<Profile> Profiles => Set<Profile>();
    public DbSet<Invitation> Invitations => Set<Invitation>();
    
    // Business Features
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderLine> OrderLines => Set<OrderLine>();
    public DbSet<SystemSetting> SystemSettings => Set<SystemSetting>();

    // Product Schema Expansion
    public DbSet<Supplier> Suppliers => Set<Supplier>();
    public DbSet<ItemOemPartNumber> ItemOemPartNumbers => Set<ItemOemPartNumber>();
    public DbSet<ItemPhoto> ItemPhotos => Set<ItemPhoto>();
    public DbSet<VehicleFitment> VehicleFitments => Set<VehicleFitment>();
    public DbSet<BulkPricingTier> BulkPricingTiers => Set<BulkPricingTier>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfiguration(new ItemConfiguration());
        modelBuilder.ApplyConfiguration(new WarehouseConfiguration());
        modelBuilder.ApplyConfiguration(new LocationConfiguration());
        modelBuilder.ApplyConfiguration(new LotConfiguration());
        modelBuilder.ApplyConfiguration(new StockConfiguration());
        modelBuilder.ApplyConfiguration(new MovementConfiguration());
        modelBuilder.ApplyConfiguration(new VehicleFitmentConfiguration());
        modelBuilder.ApplyConfiguration(new ItemOemPartNumberConfiguration());
        modelBuilder.ApplyConfiguration(new ItemPhotoConfiguration());
        modelBuilder.ApplyConfiguration(new BulkPricingTierConfiguration());
        modelBuilder.ApplyConfiguration(new SupplierConfiguration());

        // Configure SaaS Entities
        modelBuilder.Entity<Tenant>().ToTable("Tenants");
        modelBuilder.Entity<Profile>().ToTable("Profiles")
            .Property(p => p.PermissionsJson).HasColumnType("jsonb");
        modelBuilder.Entity<Invitation>().ToTable("Invitations");
        
        modelBuilder.Entity<ItemTierDiscount>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => new { e.ItemId, e.TenantId }).IsUnique();
            entity.HasOne(e => e.Item)
                  .WithMany()
                  .HasForeignKey(e => e.ItemId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        // Configure xmin as concurrency token for all Entity-derived types (PostgreSQL)
        foreach (var entityType in modelBuilder.Model.GetEntityTypes())
        {
            if (typeof(Entity).IsAssignableFrom(entityType.ClrType))
            {
                modelBuilder.Entity(entityType.ClrType)
                    .Property(nameof(Entity.Version))
                    .HasColumnName("xmin")
                    .HasColumnType("xid")
                    .ValueGeneratedOnAddOrUpdate()
                    .IsConcurrencyToken();

                // Multi-Tenant Global Query Filter
                var method = typeof(WmsDbContext)
                    .GetMethod(nameof(SetGlobalQueryFilter), System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance)
                    ?.MakeGenericMethod(entityType.ClrType);
                
                method?.Invoke(this, new object[] { modelBuilder });
            }
        }

        base.OnModelCreating(modelBuilder);
    }

    private void SetGlobalQueryFilter<T>(ModelBuilder modelBuilder) where T : Entity
    {
        modelBuilder.Entity<T>().HasQueryFilter(e => _tenantProvider == null || e.TenantId == _tenantProvider.GetTenantId());
    }

    public override int SaveChanges()
    {
        SetTenantIdOnAddedEntities();
        return base.SaveChanges();
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        SetTenantIdOnAddedEntities();
        return base.SaveChangesAsync(cancellationToken);
    }

    private void SetTenantIdOnAddedEntities()
    {
        if (_tenantProvider == null) return;

        var tenantId = _tenantProvider.GetTenantId();
        var addedEntities = ChangeTracker.Entries<Entity>()
            .Where(e => e.State == EntityState.Added);

        foreach (var entry in addedEntities)
        {
            if (entry.Entity.TenantId == Guid.Empty)
            {
                entry.Entity.TenantId = tenantId;
            }
        }
    }
}