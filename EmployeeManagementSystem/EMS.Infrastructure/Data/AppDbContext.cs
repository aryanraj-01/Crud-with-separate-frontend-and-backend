using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using EMS.Core.Models;


namespace EMS.Infrastructure.Data;

/// <summary>
/// AppDbContext is kept ONLY for ASP.NET Identity (AspNetUsers, AspNetRoles, etc.).
/// Employees and Departments tables are managed by Dapper repositories.
/// </summary>
public class AppDbContext : IdentityDbContext<ApplicationUser>
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options) { }

    public DbSet<RefreshToken> RefreshTokens { get; set; }
    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
    }
}
