using Dapper;
using EMS.Core.Models;
using Npgsql;

namespace EMS.Infrastructure.Repositories;

public class EmployeeRepository
{
    private readonly string _connectionString;

    public EmployeeRepository(string connectionString)
    {
        _connectionString = connectionString;
    }

    private NpgsqlConnection CreateConnection() => new(_connectionString);

    // READ ALL - with department name via JOIN
    public async Task<IEnumerable<Employee>> GetAllAsync()
    {
        const string sql = @"
            SELECT e.""Id"", e.""Name"", e.""Email"", e.""Salary"", e.""DepartmentId"",
                   d.""Name"" AS ""DepartmentName""
            FROM ""Employees"" e
            LEFT JOIN ""Departments"" d ON e.""DepartmentId"" = d.""Id""
            ORDER BY e.""Id"";";

        await using var conn = CreateConnection();
        return await conn.QueryAsync<Employee>(sql);
    }

    // READ ONE
    public async Task<Employee?> GetByIdAsync(int id)
    {
        const string sql = @"
            SELECT e.""Id"", e.""Name"", e.""Email"", e.""Salary"", e.""DepartmentId"",
                   d.""Name"" AS ""DepartmentName""
            FROM ""Employees"" e
            LEFT JOIN ""Departments"" d ON e.""DepartmentId"" = d.""Id""
            WHERE e.""Id"" = @Id;";

        await using var conn = CreateConnection();
        return await conn.QueryFirstOrDefaultAsync<Employee>(sql, new { Id = id });
    }
    // NEW: READ BY EMAIL
    public async Task<Employee?> GetByEmailAsync(string email)
    {
        const string sql = @"
            SELECT e.""Id"", e.""Name"", e.""Email"", e.""Salary"", e.""DepartmentId"",
                   d.""Name"" AS ""DepartmentName""
            FROM ""Employees"" e
            LEFT JOIN ""Departments"" d ON e.""DepartmentId"" = d.""Id""
            WHERE e.""Email"" = @Email
            LIMIT 1;";

        await using var conn = CreateConnection();
        return await conn.QueryFirstOrDefaultAsync<Employee>(sql, new { Email = email });
    }

    // CREATE 
    public async Task CreateAsync(Employee emp)
    {
        // CreatedAt is included defensively in case the existing table schema has it.
        // If the column doesn't exist, use the simpler INSERT below instead.
        const string sql = @"
            INSERT INTO ""Employees"" (""Name"", ""Email"", ""Salary"", ""DepartmentId"", ""CreatedAt"")
            VALUES (@Name, @Email, @Salary, @DepartmentId, @CreatedAt);";

        await using var conn = CreateConnection();
        await conn.ExecuteAsync(sql, new
        {
            emp.Name,
            emp.Email,
            emp.Salary,
            emp.DepartmentId,
            CreatedAt = DateTime.UtcNow
        });
    }

    // UPDATE
    public async Task UpdateAsync(Employee emp)
    {
        const string sql = @"
            UPDATE ""Employees""
            SET ""Name""         = @Name,
                ""Email""        = @Email,
                ""Salary""       = @Salary,
                ""DepartmentId"" = @DepartmentId
            WHERE ""Id"" = @Id;";

        await using var conn = CreateConnection();
        await conn.ExecuteAsync(sql, new
        {
            emp.Id,
            emp.Name,
            emp.Email,
            emp.Salary,
            emp.DepartmentId
        });
    }

    // DELETE
    public async Task DeleteAsync(int id)
    {
        const string sql = @"DELETE FROM ""Employees"" WHERE ""Id"" = @Id;";
        await using var conn = CreateConnection();
        await conn.ExecuteAsync(sql, new { Id = id });
    }
}
