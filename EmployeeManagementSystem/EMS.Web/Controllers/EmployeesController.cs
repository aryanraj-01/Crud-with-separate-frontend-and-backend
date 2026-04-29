using EMS.Core.Models;
using EMS.Infrastructure.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using BCrypt.Net;

namespace EMS.Web.Controllers;

[Authorize(Roles = "Admin")]
public class EmployeesController : Controller
{
    private readonly EmployeeRepository _employeeRepo;
    private readonly DepartmentRepository _departmentRepo;

    public EmployeesController(EmployeeRepository employeeRepo, DepartmentRepository departmentRepo)
    {
        _employeeRepo   = employeeRepo;
        _departmentRepo = departmentRepo;
    }

    // GET: /Employees
    public async Task<IActionResult> Index(string search, int page = 1)
    {
        int pageSize = 5;

        var employees = await _employeeRepo.GetAllAsync();

        // 🔍 Apply search FIRST
        if (!string.IsNullOrEmpty(search))
        {
            employees = employees
                .Where(e => e.Name.Contains(search, StringComparison.OrdinalIgnoreCase)
                         || e.Email.Contains(search, StringComparison.OrdinalIgnoreCase))
                .ToList();
        }

        var totalCount = employees.Count();

        // 📄 Apply pagination AFTER search
        var pagedEmployees = employees
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        ViewBag.CurrentPage = page;
        ViewBag.TotalPages = (int)Math.Ceiling((double)totalCount / pageSize);
        ViewBag.Search = search; // VERY IMPORTANT

        return View(pagedEmployees);
    }

    // GET: /Employees/Create
    public async Task<IActionResult> Create()
    {
        ViewBag.Departments = await _departmentRepo.GetAllAsync();
        return View();
    }

    // POST: /Employees/Create
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Create(Employee model)
    {
        if (!ModelState.IsValid)
        {
            ViewBag.Departments = await _departmentRepo.GetAllAsync();
            return View(model);
        }

        await _employeeRepo.CreateAsync(model);
        return RedirectToAction(nameof(Index));
    }

    // GET: /Employees/Edit/5
    public async Task<IActionResult> Edit(int id)
    {
        var employee = await _employeeRepo.GetByIdAsync(id);
        if (employee == null) return NotFound();

        ViewBag.Departments = await _departmentRepo.GetAllAsync();
        return View(employee);
    }

    // POST: /Employees/Edit/5
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Edit(Employee model)
    {
        if (!ModelState.IsValid)
        {
            ViewBag.Departments = await _departmentRepo.GetAllAsync();
            return View(model);
        }

        await _employeeRepo.UpdateAsync(model);
        return RedirectToAction(nameof(Index));
    }

    // GET: /Employees/Delete/5
    public async Task<IActionResult> Delete(int id)
    {
        var employee = await _employeeRepo.GetByIdAsync(id);
        if (employee == null) return NotFound();
        return View(employee);
    }

    // POST: /Employees/Delete/5
    [HttpPost, ActionName("Delete")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> DeleteConfirmed(int id)
    {
        await _employeeRepo.DeleteAsync(id);
        return RedirectToAction(nameof(Index));
    }
}
