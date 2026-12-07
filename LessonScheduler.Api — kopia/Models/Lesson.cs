
namespace LessonScheduler.Api.Models;

public class Lesson
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    // Język, w którym prowadzone są zajęcia
    public string Language { get; set; } = "Angielski";

    // Poziom zaawansowania według skali CEFR
    public string Level { get; set; } = "A1";

    // Typ zajęć: Indywidualne lub Grupowe
    public string LessonType { get; set; } = "Indywidualne";

    public DateTime StartTime { get; set; }

    public DateTime EndTime { get; set; }

    public decimal Price { get; set; }

    public bool IsAvailable { get; set; } = true;

    // Konto nauczyciela prowadzącego lekcję
    public string? TeacherId { get; set; }
}
