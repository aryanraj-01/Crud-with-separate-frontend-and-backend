using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

public class EmployeeController : Controller
{
    [Authorize(Roles = "Employee")]
    public IActionResult Dashboard()
    {
        return View();
    }
}