
using System.Security.Claims;
using LessonScheduler.Api.Data;
using LessonScheduler.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LessonScheduler.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class LessonsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public LessonsController(ApplicationDbContext context)
    {
        _context = context;
    }

    // Publiczna lista dostępnych lekcji
    [HttpGet]
    public async Task<ActionResult<IEnumerable<Lesson>>> GetLessons()
    {
        return await _context.Lessons
            .Where(lesson => lesson.IsAvailable)
            .ToListAsync();
    }

    // Pobierz lekcje przypisane do zalogowanego nauczyciela.
    // Administrator może pobrać wszystkie lekcje.
    [Authorize(Roles = "Teacher,Admin")]
    [HttpGet("mine")]
    public async Task<ActionResult<IEnumerable<Lesson>>> GetMyLessons()
    {
        var currentUserId =
            User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (string.IsNullOrWhiteSpace(currentUserId))
        {
            return Unauthorized();
        }

        var query = _context.Lessons.AsQueryable();

        if (!User.IsInRole("Admin"))
        {
            query = query.Where(
                lesson => lesson.TeacherId == currentUserId);
        }

        var lessons = await query
            .OrderBy(lesson => lesson.StartTime)
            .ToListAsync();

        return Ok(lessons);
    }

    // Pobierz lekcję po ID
    [HttpGet("{id:int}")]
    public async Task<ActionResult<Lesson>> GetLesson(int id)
    {
        var lesson = await _context.Lessons.FindAsync(id);

        if (lesson == null)
        {
            return NotFound();
        }

        return lesson;
    }

    // Dodaj lekcję — Teacher lub Admin
    [Authorize(Roles = "Teacher,Admin")]
    [HttpPost]
    public async Task<ActionResult<Lesson>> CreateLesson(Lesson lesson)
    {
        if (lesson.EndTime <= lesson.StartTime)
        {
            return BadRequest(
                "Godzina zakończenia musi być późniejsza niż rozpoczęcia.");
        }

        if (lesson.Price < 0)
        {
            return BadRequest("Cena lekcji nie może być ujemna.");
        }

        // Nauczyciel może tworzyć lekcje wyłącznie na swoim koncie.
        // Administrator może wskazać nauczyciela, a jeśli go nie poda,
        // lekcja zostanie przypisana do administratora.
        if (User.IsInRole("Admin"))
        {
            if (string.IsNullOrWhiteSpace(lesson.TeacherId))
            {
                lesson.TeacherId =
                    User.FindFirstValue(ClaimTypes.NameIdentifier);
            }
        }
        else
        {
            lesson.TeacherId =
                User.FindFirstValue(ClaimTypes.NameIdentifier);
        }

        // Nie pozwalaj zaplanować dwóch lekcji tego samego nauczyciela
        // w nakładających się terminach.
        if (!string.IsNullOrWhiteSpace(lesson.TeacherId))
        {
            var teacherHasConflict = await _context.Lessons.AnyAsync(existing =>
                existing.TeacherId == lesson.TeacherId &&
                existing.StartTime < lesson.EndTime &&
                existing.EndTime > lesson.StartTime);

            if (teacherHasConflict)
            {
                return Conflict(
                    "Nauczyciel ma już lekcję zaplanowaną w tym przedziale czasu.");
            }
        }

        _context.Lessons.Add(lesson);
        await _context.SaveChangesAsync();

        return CreatedAtAction(
            nameof(GetLesson),
            new { id = lesson.Id },
            lesson);
    }

    // Edytuj lekcję — właściciel lub Admin
    [Authorize(Roles = "Teacher,Admin")]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateLesson(
        int id,
        Lesson updatedLesson)
    {
        if (id != updatedLesson.Id)
        {
            return BadRequest(
                "ID w adresie i treści żądania muszą być takie same.");
        }

        var lesson = await _context.Lessons.FindAsync(id);

        if (lesson == null)
        {
            return NotFound();
        }

        var currentUserId =
            User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!User.IsInRole("Admin") &&
            lesson.TeacherId != currentUserId)
        {
            return Forbid();
        }

        if (updatedLesson.EndTime <= updatedLesson.StartTime)
        {
            return BadRequest(
                "Godzina zakończenia musi być późniejsza niż rozpoczęcia.");
        }

        if (updatedLesson.Price < 0)
        {
            return BadRequest("Cena lekcji nie może być ujemna.");
        }

        // Sprawdź konflikt z innymi lekcjami tego samego nauczyciela.
        if (!string.IsNullOrWhiteSpace(lesson.TeacherId))
        {
            var teacherHasConflict = await _context.Lessons.AnyAsync(existing =>
                existing.Id != id &&
                existing.TeacherId == lesson.TeacherId &&
                existing.StartTime < updatedLesson.EndTime &&
                existing.EndTime > updatedLesson.StartTime);

            if (teacherHasConflict)
            {
                return Conflict(
                    "Nauczyciel ma już inną lekcję zaplanowaną w tym przedziale czasu.");
            }
        }

        // Sprawdź, czy nowy termin nie koliduje z inną lekcją
        // zarezerwowaną przez któregokolwiek ucznia zapisującego się na tę lekcję.
        var studentsWithBookingsForThisLesson = await _context.Bookings
            .Where(booking => booking.LessonId == id)
            .Select(booking => booking.StudentId)
            .ToListAsync();

        if (studentsWithBookingsForThisLesson.Count > 0)
        {
            var studentConflict = await _context.Bookings
                .Include(booking => booking.Lesson)
                .AnyAsync(booking =>
                    studentsWithBookingsForThisLesson.Contains(
                        booking.StudentId) &&
                    booking.LessonId != id &&
                    booking.Lesson.StartTime < updatedLesson.EndTime &&
                    booking.Lesson.EndTime > updatedLesson.StartTime);

            if (studentConflict)
            {
                return Conflict(
                    "Nowy termin koliduje z inną rezerwacją ucznia zapisanego na tę lekcję.");
            }
        }

        lesson.Title = updatedLesson.Title;
        lesson.Description = updatedLesson.Description;
        lesson.Language = updatedLesson.Language;
        lesson.Level = updatedLesson.Level;
        lesson.LessonType = updatedLesson.LessonType;
        lesson.StartTime = updatedLesson.StartTime;
        lesson.EndTime = updatedLesson.EndTime;
        lesson.Price = updatedLesson.Price;
        lesson.IsAvailable = updatedLesson.IsAvailable;

        // Nie pozwalaj zmieniać TeacherId przez treść żądania.
        await _context.SaveChangesAsync();

        return NoContent();
    }

    // Usuń lekcję — właściciel lub Admin
    [Authorize(Roles = "Teacher,Admin")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteLesson(int id)
    {
        var lesson = await _context.Lessons.FindAsync(id);

        if (lesson == null)
        {
            return NotFound();
        }

        var currentUserId =
            User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!User.IsInRole("Admin") &&
            lesson.TeacherId != currentUserId)
        {
            return Forbid();
        }

        _context.Lessons.Remove(lesson);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}
