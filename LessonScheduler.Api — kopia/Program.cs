
using LessonScheduler.Api.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.OpenApi;

var builder = WebApplication.CreateBuilder(args);

// Kontrolery i Swagger
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();

builder.Services.AddSwaggerGen(options =>
{
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Wklej accessToken otrzymany po zalogowaniu."
    });

    options.AddSecurityRequirement(document =>
        new OpenApiSecurityRequirement
        {
            [new OpenApiSecuritySchemeReference("Bearer", document)] = []
        });
});

// CORS - zezwolenie na komunikację z frontendem React
builder.Services.AddCors(options =>
{
    options.AddPolicy("ReactFrontend", policy =>
    {
        policy
            .WithOrigins("http://localhost:5173")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

// Połączenie z SQL Serverem
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection")));

// Identity z obsługą ról
builder.Services
    .AddIdentityApiEndpoints<IdentityUser>()
    .AddRoles<IdentityRole>()
    .AddEntityFrameworkStores<ApplicationDbContext>();

var app = builder.Build();

// Swagger w środowisku deweloperskim
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseCors("ReactFrontend");
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Endpointy rejestracji i logowania
var identityEndpoints = app.MapIdentityApi<IdentityUser>();

// Domyślna rejestracja Identity jest dostępna wyłącznie dla administratora.
// Publiczna rejestracja odbywa się przez RegistrationController.
identityEndpoints.Add(endpointBuilder =>
{
    if (endpointBuilder is Microsoft.AspNetCore.Routing.RouteEndpointBuilder route &&
        string.Equals(
            route.RoutePattern.RawText,
            "/register",
            StringComparison.OrdinalIgnoreCase))
    {
        endpointBuilder.Metadata.Add(
            new Microsoft.AspNetCore.Authorization.AuthorizeAttribute
            {
                Roles = "Admin"
            });
    }
});


// Endpoint do sprawdzania istniejących ról
app.MapGet("/api/roles", async (RoleManager<IdentityRole> roleManager) =>
{
    var roles = await roleManager.Roles
        .Select(role => role.Name)
        .ToListAsync();

    return Results.Ok(roles);
});

// Tworzenie ról i administratora
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;

    var roleManager =
        services.GetRequiredService<RoleManager<IdentityRole>>();

    var userManager =
        services.GetRequiredService<UserManager<IdentityUser>>();

    var configuration =
        services.GetRequiredService<IConfiguration>();

    string[] roles = { "Student", "Teacher", "Admin" };

    foreach (var role in roles)
    {
        if (!await roleManager.RoleExistsAsync(role))
        {
            var result =
                await roleManager.CreateAsync(new IdentityRole(role));

            if (!result.Succeeded)
            {
                throw new Exception(
                    $"Nie udało się utworzyć roli {role}: " +
                    string.Join(", ",
                        result.Errors.Select(e => e.Description)));
            }
        }
    }

    // Utworzenie administratora na podstawie User Secrets
    var adminEmail = configuration["AdminSeed:Email"];
    var adminPassword = configuration["AdminSeed:Password"];

    if (string.IsNullOrWhiteSpace(adminEmail) ||
        string.IsNullOrWhiteSpace(adminPassword))
    {
        throw new Exception(
            "Brakuje AdminSeed:Email lub AdminSeed:Password w User Secrets.");
    }

    var adminUser = await userManager.FindByEmailAsync(adminEmail);

    if (adminUser == null)
    {
        adminUser = new IdentityUser
        {
            UserName = adminEmail,
            Email = adminEmail,
            EmailConfirmed = true
        };

        var createResult =
            await userManager.CreateAsync(adminUser, adminPassword);

        if (!createResult.Succeeded)
        {
            throw new Exception(
                "Nie udało się utworzyć administratora: " +
                string.Join(", ",
                    createResult.Errors.Select(e => e.Description)));
        }
    }

    if (!await userManager.IsInRoleAsync(adminUser, "Admin"))
    {
        var roleResult =
            await userManager.AddToRoleAsync(adminUser, "Admin");

        if (!roleResult.Succeeded)
        {
            throw new Exception(
                "Nie udało się przypisać roli Admin: " +
                string.Join(", ",
                    roleResult.Errors.Select(e => e.Description)));
        }
    }
}

app.Run();


