
namespace EMS.Core.Models;

public class UserSecurityQuestion
{
    public int Id { get; set; }
    public string UserId { get; set; } = string.Empty;
    public string Question1 { get; set; } = string.Empty;
    public string Answer1Hash { get; set; } = string.Empty;
    public string Question2 { get; set; } = string.Empty;
    public string Answer2Hash { get; set; } = string.Empty;
}