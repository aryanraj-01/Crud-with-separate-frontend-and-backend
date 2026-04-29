using EMS.Core.Models;
using EMS.Infrastructure.Data;
using EMS.Infrastructure.Repositories;
using EMS.Web.ViewModels;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

[Route("api/[controller]")]
[ApiController]
public class AuthApiController : ControllerBase
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly AppDbContext _context;
    private readonly EmployeeRepository _employeeRepo;
    private readonly SecurityQuestionRepository _securityRepo;

    public AuthApiController(
        UserManager<ApplicationUser> userManager,
        AppDbContext context,
        EmployeeRepository employeeRepo,
        SecurityQuestionRepository securityRepo)
    {
        _userManager = userManager;
        _context = context;
        _employeeRepo = employeeRepo;
        _securityRepo = securityRepo;
    }

    // ── Helpers ────────────────────────────────────────────────────────
    private string GenerateJwtToken(ApplicationUser user, IList<string> roles)
    {
        var claims = new List<Claim>
        {
            new(ClaimTypes.Name,           user.Email   ?? ""),
            new(ClaimTypes.NameIdentifier, user.Id),
            new("fullName",                user.FullName ?? "")
        };
        foreach (var r in roles) claims.Add(new Claim(ClaimTypes.Role, r));

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes("THIS_IS_MY_SUPER_SECRET_KEY_12345_ABCDE"));
        var token = new JwtSecurityToken(
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(60),
            signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    private static string GenerateRefreshToken()
    {
        var bytes = new byte[64];
        using var rng = System.Security.Cryptography.RandomNumberGenerator.Create();
        rng.GetBytes(bytes);
        return Convert.ToBase64String(bytes);
    }

    // ── POST /api/AuthApi/login ────────────────────────────────────────
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginVM model)
    {
        var user = await _userManager.FindByEmailAsync(model.Email);
        if (user == null || !await _userManager.CheckPasswordAsync(user, model.Password))
            return Unauthorized("Invalid credentials.");

        var roles = await _userManager.GetRolesAsync(user);
        var accessToken = GenerateJwtToken(user, roles);
        var refreshToken = GenerateRefreshToken();

        _context.RefreshTokens.Add(new RefreshToken
        {
            UserId = user.Id,
            Token = refreshToken,
            ExpiryDate = DateTime.UtcNow.AddDays(7),
            IsRevoked = false
        });
        await _context.SaveChangesAsync();

        return Ok(new
        {
            accessToken,
            refreshToken,
            role = roles.FirstOrDefault() ?? "",
            fullName = user.FullName ?? "",
            email = user.Email ?? ""
        });
    }

    // ── POST /api/AuthApi/register ─────────────────────────────────────
    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterVM model)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        // Must not already have an account
        if (await _userManager.FindByEmailAsync(model.Email) != null)
            return Conflict("An account already exists with this email. Please login.");

        // Email must be in the Employees table (admin pre-added them)
        var employee = await _employeeRepo.GetByEmailAsync(model.Email);
        if (employee == null)
            return BadRequest("You are not authorised. Ask your Admin to add you first.");

        if (employee.IsRegistered)
            return Conflict("Account already created for this email. Please login.");

        var user = new ApplicationUser { UserName = model.Email, Email = model.Email, FullName = model.FullName };
        var result = await _userManager.CreateAsync(user, model.Password);

        if (!result.Succeeded)
            return BadRequest(string.Join("; ", result.Errors.Select(e => e.Description)));

        await _userManager.AddToRoleAsync(user, "Employee");

        employee.IsRegistered = true;
        await _employeeRepo.UpdateAsync(employee);

        return Ok(new { userId = user.Id, message = "Registered! Please set your security questions." });
    }

    // ── POST /api/AuthApi/set-security-questions ───────────────────────
    [HttpPost("set-security-questions")]
    public async Task<IActionResult> SetSecurityQuestions([FromBody] SetSecurityQuestionsVM model)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);
        if (string.IsNullOrWhiteSpace(model.UserId)) return BadRequest("UserId is required.");

        if (await _userManager.FindByIdAsync(model.UserId) == null)
            return NotFound("User not found.");

        await _securityRepo.UpsertAsync(new UserSecurityQuestion
        {
            UserId = model.UserId,
            Question1 = model.Question1,
            Answer1Hash = BCrypt.Net.BCrypt.HashPassword(model.Answer1.Trim().ToLower()),
            Question2 = model.Question2,
            Answer2Hash = BCrypt.Net.BCrypt.HashPassword(model.Answer2.Trim().ToLower())
        });

        return Ok(new { message = "Security questions saved. You can now login." });
    }

    // ── POST /api/AuthApi/forgot-password ──────────────────────────────
    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordVM model)
    {
        var user = await _userManager.FindByEmailAsync(model.Email);
        if (user == null) return NotFound("No account found with that email.");

        var q = await _securityRepo.GetByUserIdAsync(user.Id);
        if (q == null) return BadRequest("No security questions set for this account.");

        return Ok(new { userId = user.Id, question1 = q.Question1, question2 = q.Question2 });
    }

    // ── POST /api/AuthApi/verify-security-questions ────────────────────
    [HttpPost("verify-security-questions")]
    public async Task<IActionResult> VerifySecurityQuestions([FromBody] VerifySecurityQuestionsVM model)
    {
        var q = await _securityRepo.GetByUserIdAsync(model.UserId);
        if (q == null) return BadRequest("Security questions not found.");

        bool ok1 = BCrypt.Net.BCrypt.Verify(model.Answer1.Trim().ToLower(), q.Answer1Hash);
        bool ok2 = BCrypt.Net.BCrypt.Verify(model.Answer2.Trim().ToLower(), q.Answer2Hash);

        if (!ok1 || !ok2) return BadRequest("One or more answers are incorrect.");

        return Ok(new { userId = model.UserId, verified = true });
    }

    // ── POST /api/AuthApi/reset-password ───────────────────────────────
    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordVM model)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        var user = await _userManager.FindByIdAsync(model.UserId);
        if (user == null) return NotFound("User not found.");

        var token = await _userManager.GeneratePasswordResetTokenAsync(user);
        var result = await _userManager.ResetPasswordAsync(user, token, model.NewPassword);

        if (!result.Succeeded)
            return BadRequest(string.Join("; ", result.Errors.Select(e => e.Description)));

        return Ok(new { message = "Password reset successfully. Please login." });
    }

    // ── POST /api/AuthApi/refresh ──────────────────────────────────────
    [HttpPost("refresh")]
    public async Task<IActionResult> Refresh([FromBody] TokenRequest model)
    {
        var stored = await _context.RefreshTokens.FirstOrDefaultAsync(x => x.Token == model.RefreshToken);
        if (stored == null) return Unauthorized("Token not found.");
        if (stored.IsRevoked) return Unauthorized("Token already used.");
        if (stored.ExpiryDate < DateTime.UtcNow) return Unauthorized("Token expired.");

        var user = await _userManager.FindByIdAsync(stored.UserId);
        if (user == null) return Unauthorized("User not found.");

        var roles = await _userManager.GetRolesAsync(user);
        stored.IsRevoked = true;
        var newRefresh = GenerateRefreshToken();

        _context.RefreshTokens.Add(new RefreshToken
        {
            UserId = user.Id,
            Token = newRefresh,
            ExpiryDate = DateTime.UtcNow.AddDays(7),
            IsRevoked = false
        });
        await _context.SaveChangesAsync();

        return Ok(new { accessToken = GenerateJwtToken(user, roles), refreshToken = newRefresh });
    }
}