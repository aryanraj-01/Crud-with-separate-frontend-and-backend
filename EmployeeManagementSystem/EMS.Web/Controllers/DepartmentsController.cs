using EMS.Core.Models;
using EMS.Infrastructure.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using BCrypt.Net;

namespace EMS.Web.Controllers;

[Authorize(Roles = "Admin")]
public class DepartmentsController : Controller
{
    private readonly DepartmentRepository _repo;

    public DepartmentsController(DepartmentRepository repo)
    {
        _repo = repo;
    }

    // GET: /Departments
    public async Task<IActionResult> Index()
    {
        var departments = await _repo.GetAllAsync();
        return View(departments);
    }

    // GET: /Departments/Create
    public IActionResult Create() => View();

    // POST: /Departments/Create
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Create(Department department)
    {
        if (!ModelState.IsValid) return View(department);

        await _repo.CreateAsync(department);
        return RedirectToAction(nameof(Index));
    }

    // GET: /Departments/Edit/5
    public async Task<IActionResult> Edit(int id)
    {
        var dept = await _repo.GetByIdAsync(id);
        if (dept == null) return NotFound();
        return View(dept);
    }

    // POST: /Departments/Edit/5
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Edit(Department department)
    {
        if (!ModelState.IsValid) return View(department);

        await _repo.UpdateAsync(department);
        return RedirectToAction(nameof(Index));
    }

    // GET: /Departments/Delete/5
    public async Task<IActionResult> Delete(int id)
    {
        var dept = await _repo.GetByIdAsync(id);
        if (dept == null) return NotFound();
        return View(dept);
    }

    // POST: /Departments/Delete/5
    [HttpPost, ActionName("Delete")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> DeleteConfirmed(int id)
    {
        await _repo.DeleteAsync(id);
        return RedirectToAction(nameof(Index));
    }
}
