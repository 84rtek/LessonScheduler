using System.Security.Claims;
using LessonScheduler.Api.Data;
using LessonScheduler.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LessonScheduler.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Student")]
public class BookingsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public BookingsController(ApplicationDbContext context)
    {
        _context = context;
    }

    // Pobierz rezerwacje zalogowanego studenta
    [HttpGet("my")]
    public async Task<ActionResult<IEnumerable<Booking>>> GetMyBookings()
    {
        var studentId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (studentId == null)
        {
            return Unauthorized();
        }

        var bookings = await _context.Bookings
            .Include(booking => booking.Lesson)
            .Where(booking => booking.StudentId == studentId)
            .OrderByDescending(booking => booking.CreatedAt)
            .ToListAsync();

        return Ok(bookings);
    }

    // Zarezerwuj dostępną lekcję
    [HttpPost("{lessonId:int}")]
    public async Task<ActionResult<Booking>> CreateBooking(int lessonId)
    {
        var studentId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (studentId == null)
        {
            return Unauthorized();
        }

        var lesson = await _context.Lessons
            .FirstOrDefaultAsync(lesson =>
                lesson.Id == lessonId && lesson.IsAvailable);

        if (lesson == null)
        {
            return NotFound("Nie znaleziono dostępnej lekcji.");
        }

        // Student nie może rezerwować własnej lekcji.
        if (lesson.TeacherId == studentId)
        {
            return BadRequest("Nie możesz zarezerwować własnej lekcji.");
        }

        var alreadyBookedByStudent = await _context.Bookings
            .AnyAsync(booking =>
                booking.StudentId == studentId &&
                booking.LessonId == lessonId);

        if (alreadyBookedByStudent)
        {
            return Conflict("Ta lekcja jest już zarezerwowana przez Ciebie.");
        }

        // Założenie na obecnym etapie: jedna lekcja ma jednego ucznia.
        var alreadyBookedByAnyone = await _context.Bookings
            .AnyAsync(booking => booking.LessonId == lessonId);

        if (alreadyBookedByAnyone)
        {
            return Conflict(
                "Ta lekcja została już zarezerwowana przez innego ucznia.");
        }

        // Uczeń nie może mieć dwóch zarezerwowanych lekcji w nakładających
        // się terminach. Lekcje stykające się końcem/początkiem są dozwolone.
        var studentHasConflict = await _context.Bookings
            .Include(booking => booking.Lesson)
            .AnyAsync(booking =>
                booking.StudentId == studentId &&
                booking.LessonId != lessonId &&
                booking.Lesson.StartTime < lesson.EndTime &&
                booking.Lesson.EndTime > lesson.StartTime);

        if (studentHasConflict)
        {
            return Conflict(
                "Masz już inną rezerwację w tym przedziale czasu. Wybierz inny termin.");
        }

        var booking = new Booking
        {
            StudentId = studentId,
            LessonId = lessonId,
            CreatedAt = DateTime.UtcNow,
            Status = "Confirmed"
        };

        _context.Bookings.Add(booking);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // Unikalny indeks StudentId + LessonId chroni przed
            // równoczesnym ponownym zapisaniem tej samej lekcji.
            return Conflict(
                "Nie udało się utworzyć rezerwacji. Lekcja mogła zostać w międzyczasie zarezerwowana.");
        }

        return CreatedAtAction(
            nameof(GetMyBookings),
            new { },
            booking);
    }

    // Anuluj własną rezerwację
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> CancelBooking(int id)
    {
        var studentId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (studentId == null)
        {
            return Unauthorized();
        }

        var booking = await _context.Bookings
            .FirstOrDefaultAsync(booking =>
                booking.Id == id &&
                booking.StudentId == studentId);

        if (booking == null)
        {
            return NotFound("Nie znaleziono Twojej rezerwacji.");
        }

        _context.Bookings.Remove(booking);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}
