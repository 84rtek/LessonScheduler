
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace LessonScheduler.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class UsersController : ControllerBase
{
    private readonly UserManager<IdentityUser> _userManager;

    public UsersController(UserManager<IdentityUser> userManager)
    {
        _userManager = userManager;
    }

    // Pobierz listę użytkowników i ich role
    [HttpGet]
    public async Task<IActionResult> GetUsers()
    {
        var users = _userManager.Users.ToList();
        var result = new List<object>();

        foreach (var user in users)
        {
            var roles = await _userManager.GetRolesAsync(user);

            result.Add(new
            {
                user.Id,
                user.Email,
                Roles = roles
            });
        }

        return Ok(result);
    }

    // Zmień rolę użytkownika
    [HttpPut("{id}/role")]
    public async Task<IActionResult> UpdateRole(
        string id,
        [FromBody] UpdateRoleRequest request)
    {
        if (request.Role != "Student" &&
            request.Role != "Teacher")
        {
            return BadRequest(
                "Dozwolone role to Student i Teacher.");
        }

        var user = await _userManager.FindByIdAsync(id);

        if (user == null)
        {
            return NotFound("Nie znaleziono użytkownika.");
        }

        var currentRoles = await _userManager.GetRolesAsync(user);

        var removableRoles = currentRoles
            .Where(role => role == "Student" || role == "Teacher")
            .ToList();

        if (removableRoles.Count > 0)
        {
            var removeResult = await _userManager.RemoveFromRolesAsync(
                user, removableRoles);

            if (!removeResult.Succeeded)
            {
                return BadRequest(removeResult.Errors);
            }
        }

        var addResult = await _userManager.AddToRoleAsync(
            user, request.Role);

        if (!addResult.Succeeded)
        {
            return BadRequest(addResult.Errors);
        }

        return Ok(new
        {
            Message = "Rola użytkownika została zmieniona.",
            user.Id,
            user.Email,
            Role = request.Role
        });
    }
}

public class UpdateRoleRequest
{
    public string Role { get; set; } = string.Empty;
}
