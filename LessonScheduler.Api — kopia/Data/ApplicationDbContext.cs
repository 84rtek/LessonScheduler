
using LessonScheduler.Api.Models;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace LessonScheduler.Api.Data;

public class ApplicationDbContext : IdentityDbContext
{
    public ApplicationDbContext(
        DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public DbSet<Lesson> Lessons => Set<Lesson>();

    public DbSet<Booking> Bookings => Set<Booking>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        // Relacja: wiele rezerwacji może dotyczyć jednej lekcji
        builder.Entity<Booking>()
            .HasOne(booking => booking.Lesson)
            .WithMany()
            .HasForeignKey(booking => booking.LessonId)
            .OnDelete(DeleteBehavior.Restrict);

        // Student nie może zarezerwować tej samej lekcji wielokrotnie
        builder.Entity<Booking>()
            .HasIndex(booking => new
            {
                booking.StudentId,
                booking.LessonId
            })
            .IsUnique();
    }
}
