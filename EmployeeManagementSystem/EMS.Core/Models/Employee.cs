namespace EMS.Core.Models;

public class Employee
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public bool IsRegistered { get; set; } = false;
    public decimal Salary { get; set; }
    public int? DepartmentId { get; set; }
    public string? DepartmentName { get; set; } // populated via JOIN in Dapper
}