using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Wms.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddTieredDiscountSystem : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "BaseDiscount",
                table: "Tenants",
                newName: "DiscountSilver");

            migrationBuilder.AddColumn<decimal>(
                name: "DiscountDiamond",
                table: "Tenants",
                type: "numeric",
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<decimal>(
                name: "DiscountFree",
                table: "Tenants",
                type: "numeric",
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<decimal>(
                name: "DiscountGold",
                table: "Tenants",
                type: "numeric",
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<decimal>(
                name: "DiscountPercent",
                table: "OrderLines",
                type: "numeric",
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.CreateTable(
                name: "ItemTierDiscounts",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ItemId = table.Column<int>(type: "integer", nullable: false),
                    DiscountFree = table.Column<decimal>(type: "numeric", nullable: false),
                    DiscountSilver = table.Column<decimal>(type: "numeric", nullable: false),
                    DiscountGold = table.Column<decimal>(type: "numeric", nullable: false),
                    DiscountDiamond = table.Column<decimal>(type: "numeric", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ItemTierDiscounts", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ItemTierDiscounts_Items_ItemId",
                        column: x => x.ItemId,
                        principalTable: "Items",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ItemTierDiscounts_ItemId_TenantId",
                table: "ItemTierDiscounts",
                columns: new[] { "ItemId", "TenantId" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ItemTierDiscounts");

            migrationBuilder.DropColumn(
                name: "DiscountDiamond",
                table: "Tenants");

            migrationBuilder.DropColumn(
                name: "DiscountFree",
                table: "Tenants");

            migrationBuilder.DropColumn(
                name: "DiscountGold",
                table: "Tenants");

            migrationBuilder.DropColumn(
                name: "DiscountPercent",
                table: "OrderLines");

            migrationBuilder.RenameColumn(
                name: "DiscountSilver",
                table: "Tenants",
                newName: "BaseDiscount");
        }
    }
}
