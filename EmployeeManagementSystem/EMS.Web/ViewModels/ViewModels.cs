using System.ComponentModel.DataAnnotations;

namespace EMS.Web.ViewModels;

public class LoginVM
{
    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required, DataType(DataType.Password)]
    public string Password { get; set; } = string.Empty;
}

public class RegisterVM
{
    [Required]
    public string FullName { get; set; } = string.Empty;

    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required, DataType(DataType.Password), MinLength(6)]
    public string Password { get; set; } = string.Empty;
}

// ── Security Questions ───────────────────────────────────────────────────────

public class SetSecurityQuestionsVM
{
    // Needed by the API endpoint — not used by MVC views (they pass userId via route)
    public string? UserId { get; set; }

    [Required] public string Question1 { get; set; } = string.Empty;
    [Required] public string Answer1 { get; set; } = string.Empty;
    [Required] public string Question2 { get; set; } = string.Empty;
    [Required] public string Answer2 { get; set; } = string.Empty;
}

public class ForgotPasswordVM
{
    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;
}

public class VerifySecurityQuestionsVM
{
    public string UserId { get; set; } = string.Empty;
    public string Question1 { get; set; } = string.Empty;
    public string Question2 { get; set; } = string.Empty;
    [Required] public string Answer1 { get; set; } = string.Empty;
    [Required] public string Answer2 { get; set; } = string.Empty;
}

public class ResetPasswordVM
{
    public string UserId { get; set; } = string.Empty;

    [Required, MinLength(6), DataType(DataType.Password)]
    public string NewPassword { get; set; } = string.Empty;

    [Required, Compare(nameof(NewPassword))]
    public string ConfirmPassword { get; set; } = string.Empty;
}

public class ChangePasswordVM
{
    [Required, DataType(DataType.Password)]
    public string CurrentPassword { get; set; } = string.Empty;
    [Required] public string Question1 { get; set; } = string.Empty;
    [Required] public string Answer1 { get; set; } = string.Empty;
    [Required] public string Question2 { get; set; } = string.Empty;
    [Required] public string Answer2 { get; set; } = string.Empty;
    [Required, MinLength(6), DataType(DataType.Password)]
    public string NewPassword { get; set; } = string.Empty;
    [Required, Compare(nameof(NewPassword))]
    public string ConfirmPassword { get; set; } = string.Empty;
}