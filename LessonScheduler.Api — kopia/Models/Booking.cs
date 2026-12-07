
namespace LessonScheduler.Api.Models;

public class Booking
{
    public int Id { get; set; }

    // Student, który zarezerwował lekcję
    public string StudentId { get; set; } = string.Empty;

    // Zarezerwowana lekcja
    public int LessonId { get; set; }

    public Lesson? Lesson { get; set; }

    // Data utworzenia rezerwacji
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Status rezerwacji
    public string Status { get; set; } = "Confirmed";
}
