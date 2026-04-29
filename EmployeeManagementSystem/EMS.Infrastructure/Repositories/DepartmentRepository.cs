using Dapper;
using EMS.Core.Models;
using Npgsql;

namespace EMS.Infrastructure.Repositories;

public class DepartmentRepository
{
    private readonly string _connectionString;

    public DepartmentRepository(string connectionString)
    {
        _connectionString = connectionString;
    }

    private NpgsqlConnection CreateConnection() => new(_connectionString);

    // READ ALL
    public async Task<IEnumerable<Department>> GetAllAsync()
    {
        const string sql = @"SELECT ""Id"", ""Name"", ""Description"" FROM ""Departments"" ORDER BY ""Id"";";
        await using var conn = CreateConnection();
        return await conn.QueryAsync<Department>(sql);
    }

    // READ ONE
    public async Task<Department?> GetByIdAsync(int id)
    {
        const string sql = @"SELECT ""Id"", ""Name"", ""Description"" FROM ""Departments"" WHERE ""Id"" = @Id;";
        await using var conn = CreateConnection();
        return await conn.QueryFirstOrDefaultAsync<Department>(sql, new { Id = id });
    }

    // CREATE
    public async Task CreateAsync(Department dept)
    {
        const string sql = @"
            INSERT INTO ""Departments"" (""Name"", ""Description"")
            VALUES (@Name, @Description);";

        await using var conn = CreateConnection();
        await conn.ExecuteAsync(sql, new { dept.Name, dept.Description });
    }

    // UPDATE
    public async Task UpdateAsync(Department dept)
    {
        const string sql = @"
            UPDATE ""Departments""
            SET ""Name""        = @Name,
                ""Description"" = @Description
            WHERE ""Id"" = @Id;";

        await using var conn = CreateConnection();
        await conn.ExecuteAsync(sql, new { dept.Id, dept.Name, dept.Description });
    }

    // DELETE
    public async Task DeleteAsync(int id)
    {
        const string sql = @"DELETE FROM ""Departments"" WHERE ""Id"" = @Id;";
        await using var conn = CreateConnection();
        await conn.ExecuteAsync(sql, new { Id = id });
    }
}
