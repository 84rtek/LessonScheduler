
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace LessonScheduler.Api.Controllers;

[ApiController]
[Route("api/registration")]
public class RegistrationController : ControllerBase
{
    private readonly UserManager<IdentityUser> _userManager;
    private readonly RoleManager<IdentityRole> _roleManager;

    public RegistrationController(
        UserManager<IdentityUser> userManager,
        RoleManager<IdentityRole> roleManager)
    {
        _userManager = userManager;
        _roleManager = roleManager;
    }

    // Rejestracja nowego użytkownika z automatyczną rolą Student
    [AllowAnonymous]
    [HttpPost("register")]
    public async Task<IActionResult> Register(
        [FromBody] StudentRegistrationRequest request)
    {
        var email = request.Email.Trim();

        // Sprawdzenie, czy konto z podanym adresem już istnieje
        var existingUser = await _userManager.FindByEmailAsync(email);

        if (existingUser != null)
        {
            return Conflict(new
            {
                message = "Konto z tym adresem e-mail już istnieje."
            });
        }

        // Sprawdzenie, czy rola Student została wcześniej utworzona
        if (!await _roleManager.RoleExistsAsync("Student"))
        {
            return StatusCode(500, new
            {
                message = "Rola Student nie została zainicjalizowana."
            });
        }

        var user = new IdentityUser
        {
            UserName = email,
            Email = email
        };

        // Utworzenie konta z wykorzystaniem ASP.NET Core Identity
        var createResult = await _userManager.CreateAsync(
            user,
            request.Password);

        if (!createResult.Succeeded)
        {
            return BadRequest(new
            {
                message = string.Join(
                    " ",
                    createResult.Errors.Select(e => e.Description))
            });
        }

        // Automatyczne przypisanie roli Student
        var roleResult = await _userManager.AddToRoleAsync(
            user,
            "Student");

        if (!roleResult.Succeeded)
        {
            // Usunięcie konta, jeżeli przypisanie roli się nie powiedzie
            await _userManager.DeleteAsync(user);

            return StatusCode(500, new
            {
                message = "Nie udało się przypisać roli Student."
            });
        }

        return Ok(new
        {
            message = "Konto zostało utworzone pomyślnie.",
            email = user.Email,
            role = "Student"
        });
    }
}

public class StudentRegistrationRequest
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;
}
