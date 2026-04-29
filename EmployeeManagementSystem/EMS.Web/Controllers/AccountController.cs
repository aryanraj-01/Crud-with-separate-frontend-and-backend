using EMS.Core.Models;
using EMS.Infrastructure.Repositories;
using EMS.Web.ViewModels;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using BCrypt.Net;

namespace EMS.Web.Controllers;

public class AccountController : Controller
{
    private readonly SignInManager<ApplicationUser> _signInManager;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly SecurityQuestionRepository _securityRepo;
    private readonly EmployeeRepository _employeeRepo;

    public AccountController(
        SignInManager<ApplicationUser> signInManager,
        UserManager<ApplicationUser> userManager,
        SecurityQuestionRepository securityRepo,
        EmployeeRepository employeeRepo)
    {
        _signInManager = signInManager;
        _userManager = userManager;
        _securityRepo = securityRepo;
        _employeeRepo = employeeRepo;
    }

    // ── LOGIN ────────────────────────────────────────────────────────────────
    public IActionResult Login() => View();

    [HttpPost, ValidateAntiForgeryToken]
    public async Task<IActionResult> Login(LoginVM model)
    {
        if (!ModelState.IsValid) return View(model);

        var result = await _signInManager.PasswordSignInAsync(
            model.Email, model.Password, false, false);

        if (result.Succeeded)
        {
            var user = await _userManager.FindByEmailAsync(model.Email);

            if (user != null && await _userManager.IsInRoleAsync(user, "Admin"))
            {
                return RedirectToAction("Index", "Employees");
            }
            else if (user != null && await _userManager.IsInRoleAsync(user, "Employee"))
            {
                return RedirectToAction("Dashboard", "Employee");
            }

            // fallback (very important safety)
            return RedirectToAction("Index", "Home");
        }

        ModelState.AddModelError("", "Invalid login attempt.");
        return View(model);
    }
    // ── REGISTER ─────────────────────────────────────────────────────────────
    public IActionResult Register() => View();

    [HttpPost, ValidateAntiForgeryToken]
    public async Task<IActionResult> Register(RegisterVM model)
    {
        if (!ModelState.IsValid) return View(model);

        var existingUser = await _userManager.FindByEmailAsync(model.Email);
        if (existingUser != null)
        {
            ModelState.AddModelError("", "Account already exists. Please login.");
            return View(model);
        }

        //  STEP 1: Check if employee exists
        var employee = await _employeeRepo.GetByEmailAsync(model.Email);

        if (employee == null)
        {
            ModelState.AddModelError("", "You are not authorized. Contact Admin.");
            return View(model);
        }

        //  STEP 2: Check if already registered
        if (employee.IsRegistered)
        {
            ModelState.AddModelError("", "Account already created. Please login.");
            return View(model);
        }

        //  STEP 3: Create Identity user
        var user = new ApplicationUser
        {
            UserName = model.Email,
            Email = model.Email,
            FullName = model.FullName
        };

        var result = await _userManager.CreateAsync(user, model.Password);

        if (result.Succeeded)
        {
            await _userManager.AddToRoleAsync(user, "Employee");

            // STEP 4: Mark employee as registered
            employee.IsRegistered = true;
            await _employeeRepo.UpdateAsync(employee);

            return RedirectToAction(nameof(SetSecurityQuestions), new { userId = user.Id });
        }

        foreach (var e in result.Errors)
            ModelState.AddModelError("", e.Description);

        return View(model);
    }

    // ── SET SECURITY QUESTIONS ────────────────────────────────────────────────
    public IActionResult SetSecurityQuestions(string userId)
    {
        ViewBag.UserId = userId;
        return View();
    }

    [HttpPost, ValidateAntiForgeryToken]
    public async Task<IActionResult> SetSecurityQuestions(SetSecurityQuestionsVM model, string userId)
    {
        if (!ModelState.IsValid)
        {
            ViewBag.UserId = userId;
            return View(model);
        }

        await _securityRepo.UpsertAsync(new UserSecurityQuestion
        {
            UserId = userId,
            Question1 = model.Question1,
            Answer1Hash = BCrypt.Net.BCrypt.HashPassword(model.Answer1.Trim().ToLower()),
            Question2 = model.Question2,
            Answer2Hash = BCrypt.Net.BCrypt.HashPassword(model.Answer2.Trim().ToLower()),
        });

        return RedirectToAction(nameof(Login));
    }

    // ── FORGOT PASSWORD (STEP 1) ─────────────────────────────────────────────
    public IActionResult ForgotPassword() => View();

    [HttpPost, ValidateAntiForgeryToken]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordVM model)
    {
        if (!ModelState.IsValid) return View(model);

        var user = await _userManager.FindByEmailAsync(model.Email);

        if (user == null)
        {
            ModelState.AddModelError("", "No account found with that email.");
            return View(model);
        }

        var questions = await _securityRepo.GetByUserIdAsync(user.Id);

        if (questions == null)
        {
            ModelState.AddModelError("", "No security questions set for this account.");
            return View(model);
        }

        return RedirectToAction(nameof(VerifySecurityQuestions), new { userId = user.Id });
    }

    // ── FORGOT PASSWORD (STEP 2) ─────────────────────────────────────────────
    public async Task<IActionResult> VerifySecurityQuestions(string userId)
    {
        var questions = await _securityRepo.GetByUserIdAsync(userId);

        if (questions == null)
            return RedirectToAction(nameof(ForgotPassword));

        return View(new VerifySecurityQuestionsVM
        {
            UserId = userId,
            Question1 = questions.Question1,
            Question2 = questions.Question2
        });
    }

    [HttpPost, ValidateAntiForgeryToken]
    public async Task<IActionResult> VerifySecurityQuestions(VerifySecurityQuestionsVM model)
    {
        if (!ModelState.IsValid) return View(model);

        var questions = await _securityRepo.GetByUserIdAsync(model.UserId);

        if (questions == null)
            return RedirectToAction(nameof(ForgotPassword));

        bool a1Ok = BCrypt.Net.BCrypt.Verify(model.Answer1.Trim().ToLower(), questions.Answer1Hash);
        bool a2Ok = BCrypt.Net.BCrypt.Verify(model.Answer2.Trim().ToLower(), questions.Answer2Hash);

        if (!a1Ok || !a2Ok)
        {
            model.Question1 = questions.Question1;
            model.Question2 = questions.Question2;
            ModelState.AddModelError("", "One or more answers are incorrect.");
            return View(model);
        }

        return RedirectToAction(nameof(ResetPassword), new { userId = model.UserId });
    }

    // ── RESET PASSWORD ───────────────────────────────────────────────────────
    public IActionResult ResetPassword(string userId)
        => View(new ResetPasswordVM { UserId = userId });

    [HttpPost, ValidateAntiForgeryToken]
    public async Task<IActionResult> ResetPassword(ResetPasswordVM model)
    {
        if (!ModelState.IsValid) return View(model);

        var user = await _userManager.FindByIdAsync(model.UserId);

        if (user == null)
            return RedirectToAction(nameof(Login));

        var token = await _userManager.GeneratePasswordResetTokenAsync(user);
        var result = await _userManager.ResetPasswordAsync(user, token, model.NewPassword);

        if (result.Succeeded)
            return RedirectToAction(nameof(Login));

        foreach (var e in result.Errors)
            ModelState.AddModelError("", e.Description);

        return View(model);
    }

    // ── CHANGE PASSWORD ──────────────────────────────────────────────────────
    [Authorize]
    public async Task<IActionResult> ChangePassword()
    {
        var user = await _userManager.GetUserAsync(User);
        var questions = user != null ? await _securityRepo.GetByUserIdAsync(user.Id) : null;

        if (questions == null)
            return RedirectToAction(nameof(SetSecurityQuestions), new { userId = user?.Id });

        return View(new ChangePasswordVM
        {
            Question1 = questions.Question1,
            Question2 = questions.Question2
        });
    }

    [Authorize, HttpPost, ValidateAntiForgeryToken]
    public async Task<IActionResult> ChangePassword(ChangePasswordVM model)
    {
        var user = await _userManager.GetUserAsync(User);

        if (user == null)
            return RedirectToAction(nameof(Login));

        if (!ModelState.IsValid)
            return View(model);

        var passwordOk = await _userManager.CheckPasswordAsync(user, model.CurrentPassword);

        if (!passwordOk)
        {
            ModelState.AddModelError(nameof(model.CurrentPassword), "Current password is incorrect.");
            return View(model);
        }

        var questions = await _securityRepo.GetByUserIdAsync(user.Id);

        if (questions == null)
            return RedirectToAction(nameof(SetSecurityQuestions), new { userId = user.Id });

        bool a1Ok = BCrypt.Net.BCrypt.Verify(model.Answer1.Trim().ToLower(), questions.Answer1Hash);
        bool a2Ok = BCrypt.Net.BCrypt.Verify(model.Answer2.Trim().ToLower(), questions.Answer2Hash);

        if (!a1Ok || !a2Ok)
        {
            model.Question1 = questions.Question1;
            model.Question2 = questions.Question2;
            ModelState.AddModelError("", "One or more security answers are incorrect.");
            return View(model);
        }

        var token = await _userManager.GeneratePasswordResetTokenAsync(user);
        var result = await _userManager.ResetPasswordAsync(user, token, model.NewPassword);

        if (result.Succeeded)
        {
            await _signInManager.RefreshSignInAsync(user);

            TempData["Success"] = "Password changed successfully!";

            return RedirectToAction("Index",
                await _userManager.IsInRoleAsync(user, "Admin") ? "Admin" : "Employees");
        }

        foreach (var e in result.Errors)
            ModelState.AddModelError("", e.Description);

        return View(model);
    }

    // ── LOGOUT ────────────────────────────────────────────────────────────────
    public async Task<IActionResult> Logout()
    {
        await _signInManager.SignOutAsync();
        return RedirectToAction(nameof(Login));
    }
}