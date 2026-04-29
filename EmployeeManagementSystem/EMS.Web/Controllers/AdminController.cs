using EMS.Infrastructure.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using BCrypt.Net;

namespace EMS.Web.Controllers;

[Authorize(Roles = "Admin")]
public class AdminController : Controller
{
    private readonly EmployeeRepository   _employeeRepo;
    private readonly DepartmentRepository _departmentRepo;

    public AdminController(EmployeeRepository employeeRepo, DepartmentRepository departmentRepo)
    {
        _employeeRepo   = employeeRepo;
        _departmentRepo = departmentRepo;
    }

    public async Task<IActionResult> Index()
    {
        var employees   = await _employeeRepo.GetAllAsync();
        var departments = await _departmentRepo.GetAllAsync();

        ViewBag.TotalEmployees   = employees.Count();
        ViewBag.TotalDepartments = departments.Count();

        return View();
    }
}
