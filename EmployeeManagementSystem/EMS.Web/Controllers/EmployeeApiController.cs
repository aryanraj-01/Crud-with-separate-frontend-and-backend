using EMS.Core.Models;
using EMS.Infrastructure.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

[ApiController]
[Route("api/v{version:apiVersion}/[controller]")]
[ApiVersion("1.0")]
[Authorize(AuthenticationSchemes = "JwtBearer")]
public class EmployeeApiController : ControllerBase
{
    private readonly EmployeeRepository _employeeRepo;
    private readonly DepartmentRepository _departmentRepo;

    public EmployeeApiController(EmployeeRepository employeeRepo, DepartmentRepository departmentRepo)
    {
        _employeeRepo = employeeRepo;
        _departmentRepo = departmentRepo;
    }

    // ── GET /api/v1/EmployeeApi/all  (Admin only) ──────────────────────
    [Authorize(Roles = "Admin")]
    [HttpGet("all")]
    public async Task<IActionResult> GetAllEmployees()
    {
        var employees = await _employeeRepo.GetAllAsync();
        return Ok(employees);
    }

    // ── GET /api/v1/EmployeeApi/{id} ───────────────────────────────────
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetEmployee(int id)
    {
        var emp = await _employeeRepo.GetByIdAsync(id);
        if (emp == null) return NotFound($"Employee {id} not found.");
        return Ok(emp);
    }

    // ── GET /api/v1/EmployeeApi/me ─────────────────────────────────────
    /// <summary>Returns the profile of the currently logged-in employee.</summary>
    [HttpGet("me")]
    public async Task<IActionResult> GetMyProfile()
    {
        var email = User.FindFirstValue(ClaimTypes.Name);
        if (string.IsNullOrEmpty(email)) return Unauthorized();

        var emp = await _employeeRepo.GetByEmailAsync(email);
        if (emp == null) return NotFound("Employee profile not found.");

        return Ok(emp);
    }

    // ── POST /api/v1/EmployeeApi/create  (Admin only) ──────────────────
    [Authorize(Roles = "Admin")]
    [HttpPost("create")]
    public async Task<IActionResult> CreateEmployee([FromBody] Employee model)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        var existing = await _employeeRepo.GetByEmailAsync(model.Email);
        if (existing != null)
            return Conflict($"An employee with email '{model.Email}' already exists.");

        if (model.DepartmentId.HasValue)
        {
            var dept = await _departmentRepo.GetByIdAsync(model.DepartmentId.Value);
            if (dept == null) return BadRequest($"Department {model.DepartmentId} does not exist.");
        }

        await _employeeRepo.CreateAsync(model);
        return Ok(new { message = "Employee created successfully." });
    }

    // ── PUT /api/v1/EmployeeApi/update/{id}  (Admin only) ──────────────
    [Authorize(Roles = "Admin")]
    [HttpPut("update/{id:int}")]
    public async Task<IActionResult> UpdateEmployee(int id, [FromBody] Employee model)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);

        var existing = await _employeeRepo.GetByIdAsync(id);
        if (existing == null) return NotFound($"Employee {id} not found.");

        var emailOwner = await _employeeRepo.GetByEmailAsync(model.Email);
        if (emailOwner != null && emailOwner.Id != id)
            return Conflict($"Email '{model.Email}' is used by another employee.");

        if (model.DepartmentId.HasValue)
        {
            var dept = await _departmentRepo.GetByIdAsync(model.DepartmentId.Value);
            if (dept == null) return BadRequest($"Department {model.DepartmentId} does not exist.");
        }

        model.Id = id;
        await _employeeRepo.UpdateAsync(model);
        return Ok(new { message = "Employee updated successfully." });
    }

    // ── DELETE /api/v1/EmployeeApi/delete/{id}  (Admin only) ───────────
    [Authorize(Roles = "Admin")]
    [HttpDelete("delete/{id:int}")]
    public async Task<IActionResult> DeleteEmployee(int id)
    {
        var existing = await _employeeRepo.GetByIdAsync(id);
        if (existing == null) return NotFound($"Employee {id} not found.");

        await _employeeRepo.DeleteAsync(id);
        return Ok(new { message = "Employee deleted successfully." });
    }
}