using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LessonScheduler.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddTeacherIdToLesson : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "TeacherId",
                table: "Lessons",
                type: "nvarchar(max)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "TeacherId",
                table: "Lessons");
        }
    }
}
