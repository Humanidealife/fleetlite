using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FleetLite.Api.Migrations
{
    /// <inheritdoc />
    public partial class SortieDeParc : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Vehicules_Immatriculation",
                table: "Vehicules");

            migrationBuilder.AddColumn<DateOnly>(
                name: "DateSortieParc",
                table: "Vehicules",
                type: "date",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Vehicules_EnParc_Immatriculation",
                table: "Vehicules",
                column: "Immatriculation",
                unique: true,
                filter: "[DateSortieParc] IS NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Vehicules_EnParc_Immatriculation",
                table: "Vehicules");

            migrationBuilder.DropColumn(
                name: "DateSortieParc",
                table: "Vehicules");

            migrationBuilder.CreateIndex(
                name: "IX_Vehicules_Immatriculation",
                table: "Vehicules",
                column: "Immatriculation",
                unique: true);
        }
    }
}
