using Dapper;
using EMS.Core.Models;
using Microsoft.AspNetCore.Identity;
using Npgsql;

namespace EMS.Infrastructure.Data;

public static class DbInitializer
{
    /// <summary>
    /// Creates Employees and Departments tables (if not exist) using raw SQL via Dapper,
    /// then seeds roles and the default admin user via ASP.NET Identity.
    /// </summary>
    public static async Task InitializeAsync(
        string connectionString,
        UserManager<ApplicationUser> userManager,
        RoleManager<IdentityRole> roleManager)
    {
        // --- Create tables via Dapper ---
        await using var conn = new NpgsqlConnection(connectionString);
        await conn.OpenAsync();

        await conn.ExecuteAsync(@"
    CREATE TABLE IF NOT EXISTS ""Departments"" (
        ""Id""          SERIAL PRIMARY KEY,
        ""Name""        VARCHAR(200) NOT NULL,
        ""Description"" TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS ""Employees"" (
        ""Id""           SERIAL PRIMARY KEY,
        ""Name""         VARCHAR(200) NOT NULL,
        ""Email""        VARCHAR(200) NOT NULL,
        ""Salary""       NUMERIC(18,2) NOT NULL DEFAULT 0,
        ""DepartmentId"" INT REFERENCES ""Departments""(""Id"") ON DELETE SET NULL,
        ""CreatedAt""    TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS ""UserSecurityQuestions"" (
        ""Id""          SERIAL PRIMARY KEY,
        ""UserId""      TEXT NOT NULL UNIQUE,
        ""Question1""   TEXT NOT NULL,
        ""Answer1Hash"" TEXT NOT NULL,
        ""Question2""   TEXT NOT NULL,
        ""Answer2Hash"" TEXT NOT NULL
    );
");

        // --- Seed roles ---
        if (!await roleManager.RoleExistsAsync("Admin"))
            await roleManager.CreateAsync(new IdentityRole("Admin"));

        if (!await roleManager.RoleExistsAsync("Employee"))
            await roleManager.CreateAsync(new IdentityRole("Employee"));

        // --- Seed admin user ---
        const string adminEmail = "admin@ems.com";
        var adminUser = await userManager.FindByEmailAsync(adminEmail);
        if (adminUser == null)
        {
            var user = new ApplicationUser
            {
                UserName = adminEmail,
                Email = adminEmail,
                FullName = "System Admin"
            };
            await userManager.CreateAsync(user, "Admin@123");
            await userManager.AddToRoleAsync(user, "Admin");
        }
    }
}
