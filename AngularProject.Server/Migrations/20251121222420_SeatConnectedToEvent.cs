using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AngularProject.Server.Migrations
{
    /// <inheritdoc />
    public partial class SeatConnectedToEvent : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Seats_Stadiums_StadiumId",
                table: "Seats");

            migrationBuilder.RenameColumn(
                name: "StadiumId",
                table: "Seats",
                newName: "EventId");

            migrationBuilder.RenameIndex(
                name: "IX_Seats_StadiumId",
                table: "Seats",
                newName: "IX_Seats_EventId");

            migrationBuilder.AddForeignKey(
                name: "FK_Seats_Events_EventId",
                table: "Seats",
                column: "EventId",
                principalTable: "Events",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Seats_Events_EventId",
                table: "Seats");

            migrationBuilder.RenameColumn(
                name: "EventId",
                table: "Seats",
                newName: "StadiumId");

            migrationBuilder.RenameIndex(
                name: "IX_Seats_EventId",
                table: "Seats",
                newName: "IX_Seats_StadiumId");

            migrationBuilder.AddForeignKey(
                name: "FK_Seats_Stadiums_StadiumId",
                table: "Seats",
                column: "StadiumId",
                principalTable: "Stadiums",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
