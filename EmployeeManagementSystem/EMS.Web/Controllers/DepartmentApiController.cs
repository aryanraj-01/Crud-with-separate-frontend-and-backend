using EMS.Core.Models;
using EMS.Infrastructure.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EMS.Web.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(AuthenticationSchemes = "JwtBearer")]
public class DepartmentApiController : ControllerBase
{
    private readonly DepartmentRepository _repo;

    public DepartmentApiController(DepartmentRepository repo)
    {
        _repo = repo;
    }

    // ── GET /api/DepartmentApi/all ─────────────────────────────────────
    [HttpGet("all")]
    public async Task<IActionResult> GetAll()
    {
        var departments = await _repo.GetAllAsync();
        return Ok(departments);
    }

    // ── GET /api/DepartmentApi/{id} ────────────────────────────────────
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var dept = await _repo.GetByIdAsync(id);
        if (dept == null) return NotFound($"Department with ID {id} not found.");
        return Ok(dept);
    }

    // ── POST /api/DepartmentApi/create ─────────────────────────────────
    [HttpPost("create")]
    public async Task<IActionResult> Create([FromBody] Department model)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        if (string.IsNullOrWhiteSpace(model.Name))
            return BadRequest("Department name is required.");

        await _repo.CreateAsync(model);
        return Ok(new { message = "Department created successfully." });
    }

    // ── PUT /api/DepartmentApi/update/{id} ─────────────────────────────
    [HttpPut("update/{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] Department model)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var existing = await _repo.GetByIdAsync(id);
        if (existing == null)
            return NotFound($"Department with ID {id} not found.");

        model.Id = id; // ensure route ID wins
        await _repo.UpdateAsync(model);
        return Ok(new { message = "Department updated successfully." });
    }

    // ── DELETE /api/DepartmentApi/delete/{id} ──────────────────────────
    [HttpDelete("delete/{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var existing = await _repo.GetByIdAsync(id);
        if (existing == null)
            return NotFound($"Department with ID {id} not found.");

        await _repo.DeleteAsync(id);
        return Ok(new { message = "Department deleted successfully." });
    }
}