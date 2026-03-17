// Wms.Infrastructure/Data/Configurations/ItemConfiguration.cs

using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Wms.Domain.Entities;

namespace Wms.Infrastructure.Data.Configurations;

public class ItemConfiguration : IEntityTypeConfiguration<Item>
{
    public void Configure(EntityTypeBuilder<Item> builder)
    {
        builder.ToTable("Items");

        builder.HasKey(e => e.Id);

        // ── Section 1: Identification ──
        builder.Property(e => e.Sku)
            .IsRequired()
            .HasMaxLength(50);

        builder.Property(e => e.ArCatalogCode).HasMaxLength(50);
        builder.Property(e => e.SupplierSku).HasMaxLength(100);

        // ── Section 2: Product Details ──
        builder.Property(e => e.Name)
            .IsRequired()
            .HasMaxLength(200);

        builder.Property(e => e.Description).HasMaxLength(2000);

        builder.Property(e => e.Category)
            .IsRequired()
            .HasMaxLength(50)
            .HasDefaultValue("Other");

        builder.Property(e => e.Condition)
            .IsRequired()
            .HasMaxLength(30)
            .HasDefaultValue("New (Aftermarket)");

        builder.Property(e => e.Status)
            .IsRequired()
            .HasConversion<string>()
            .HasMaxLength(20)
            .HasDefaultValue(ProductStatus.Draft);

        // ── Section 4: Pricing ──
        builder.Property(e => e.UnitSellingPrice)
            .HasPrecision(10, 2)
            .HasDefaultValue(0m);

        builder.Property(e => e.MinOrderQuantity).HasDefaultValue(1);

        // ── Section 5: Stock & Warehouse ──
        builder.Property(e => e.ReorderPoint).HasDefaultValue(0);

        builder.Property(e => e.BinLocation)
            .HasMaxLength(50)
            .HasDefaultValue("");

        builder.Property(e => e.SecondaryLocation).HasMaxLength(50);
        builder.Property(e => e.ConditionOnReceipt).HasMaxLength(20);
        builder.Property(e => e.WeightLbs).HasPrecision(8, 1);
        builder.Property(e => e.BoxLengthIn).HasPrecision(8, 1);
        builder.Property(e => e.BoxWidthIn).HasPrecision(8, 1);
        builder.Property(e => e.BoxHeightIn).HasPrecision(8, 1);
        builder.Property(e => e.StorageNotes).HasMaxLength(500);
        builder.Property(e => e.ReceivingNote).HasMaxLength(500);

        // ── Section 6: Financial ──
        builder.Property(e => e.CostPrice).HasPrecision(10, 2);
        builder.Property(e => e.LandedCost).HasPrecision(10, 2);

        // ── Section 7: Supplier & Procurement ──
        builder.Property(e => e.PiInvoiceReference).HasMaxLength(100);
        builder.Property(e => e.LeadTime).HasMaxLength(50);

        // ── Section 8: Shipment Tracking ──
        builder.Property(e => e.ShipmentContainerRef).HasMaxLength(100);
        builder.Property(e => e.PortOfEntry).HasMaxLength(100);
        builder.Property(e => e.DutyTariffRate).HasPrecision(5, 1);

        // ── Section 9: Internal Notes ──
        builder.Property(e => e.OwnerNotes).HasMaxLength(2000);
        builder.Property(e => e.SupplierRemark).HasMaxLength(500);

        // ── Legacy ──
        builder.Property(e => e.UnitOfMeasure)
            .IsRequired()
            .HasMaxLength(20);

        builder.Property(e => e.CreatedAt).IsRequired();
        builder.Property(e => e.UpdatedAt);

        // ── Barcodes (owned entities) ──
        builder.OwnsMany(e => e.Barcodes, b =>
        {
            b.ToTable("ItemBarcodes");
            b.WithOwner().HasForeignKey("ItemId");
            b.Property<int>("Id").ValueGeneratedOnAdd();
            b.HasKey("Id");
            b.Property(bc => bc.Value)
                .HasColumnName("Barcode")
                .IsRequired()
                .HasMaxLength(50);
        });

        // ── Child entity relationships ──
        builder.HasMany(e => e.OemPartNumbers)
            .WithOne(o => o.Item)
            .HasForeignKey(o => o.ItemId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(e => e.Photos)
            .WithOne(p => p.Item)
            .HasForeignKey(p => p.ItemId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(e => e.VehicleFitments)
            .WithOne(v => v.Item)
            .HasForeignKey(v => v.ItemId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(e => e.BulkPricingTiers)
            .WithOne(b => b.Item)
            .HasForeignKey(b => b.ItemId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(e => e.Supplier)
            .WithMany(s => s.Items)
            .HasForeignKey(e => e.SupplierId)
            .OnDelete(DeleteBehavior.SetNull);

        // ── Indexes ──
        builder.HasIndex(e => e.Sku).IsUnique();
        builder.HasIndex(e => e.IsActive);
        builder.HasIndex(e => e.Category);
        builder.HasIndex(e => e.Status);
        builder.HasIndex(e => e.SupplierId);
    }
}

// ── VehicleFitment Configuration ──
public class VehicleFitmentConfiguration : IEntityTypeConfiguration<VehicleFitment>
{
    public void Configure(EntityTypeBuilder<VehicleFitment> builder)
    {
        builder.ToTable("VehicleFitments");
        builder.HasKey(e => e.Id);

        builder.Property(e => e.Make).IsRequired().HasMaxLength(50);
        builder.Property(e => e.Model).IsRequired().HasMaxLength(50);
        builder.Property(e => e.Trim).HasMaxLength(200);
        builder.Property(e => e.Positions).HasMaxLength(200);
        builder.Property(e => e.AlsoFits).HasMaxLength(500);

        builder.HasIndex(e => new { e.Make, e.Model, e.YearFrom, e.YearTo });
        builder.HasIndex(e => e.ItemId);
    }
}

// ── ItemOemPartNumber Configuration ──
public class ItemOemPartNumberConfiguration : IEntityTypeConfiguration<ItemOemPartNumber>
{
    public void Configure(EntityTypeBuilder<ItemOemPartNumber> builder)
    {
        builder.ToTable("ItemOemPartNumbers");
        builder.HasKey(e => e.Id);

        builder.Property(e => e.Value).IsRequired().HasMaxLength(100);

        builder.HasIndex(e => e.Value); // For customer search
        builder.HasIndex(e => e.ItemId);
    }
}

// ── ItemPhoto Configuration ──
public class ItemPhotoConfiguration : IEntityTypeConfiguration<ItemPhoto>
{
    public void Configure(EntityTypeBuilder<ItemPhoto> builder)
    {
        builder.ToTable("ItemPhotos");
        builder.HasKey(e => e.Id);

        builder.Property(e => e.Url).IsRequired().HasMaxLength(500);
        builder.Property(e => e.SortOrder).HasDefaultValue(0);

        builder.HasIndex(e => e.ItemId);
    }
}

// ── BulkPricingTier Configuration ──
public class BulkPricingTierConfiguration : IEntityTypeConfiguration<BulkPricingTier>
{
    public void Configure(EntityTypeBuilder<BulkPricingTier> builder)
    {
        builder.ToTable("BulkPricingTiers");
        builder.HasKey(e => e.Id);

        builder.Property(e => e.PricePerUnit).HasPrecision(10, 2);

        builder.HasIndex(e => e.ItemId);
    }
}

// ── Supplier Configuration ──
public class SupplierConfiguration : IEntityTypeConfiguration<Supplier>
{
    public void Configure(EntityTypeBuilder<Supplier> builder)
    {
        builder.ToTable("Suppliers");
        builder.HasKey(e => e.Id);

        builder.Property(e => e.Name).IsRequired().HasMaxLength(100);
        builder.Property(e => e.ContactInfo).HasMaxLength(200);

        builder.HasIndex(e => e.Name);
    }
}