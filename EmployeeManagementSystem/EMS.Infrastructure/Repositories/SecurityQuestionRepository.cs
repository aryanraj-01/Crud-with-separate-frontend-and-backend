using Dapper;
using EMS.Core.Models;
using Npgsql;

namespace EMS.Infrastructure.Repositories;

public class SecurityQuestionRepository
{
    private readonly string _connectionString;
    public SecurityQuestionRepository(string connectionString) => _connectionString = connectionString;
    private NpgsqlConnection CreateConnection() => new(_connectionString);

    public async Task UpsertAsync(UserSecurityQuestion model)
    {
        const string sql = @"
            INSERT INTO ""UserSecurityQuestions"" (""UserId"", ""Question1"", ""Answer1Hash"", ""Question2"", ""Answer2Hash"")
            VALUES (@UserId, @Question1, @Answer1Hash, @Question2, @Answer2Hash)
            ON CONFLICT (""UserId"") DO UPDATE
            SET ""Question1""   = EXCLUDED.""Question1"",
                ""Answer1Hash"" = EXCLUDED.""Answer1Hash"",
                ""Question2""   = EXCLUDED.""Question2"",
                ""Answer2Hash"" = EXCLUDED.""Answer2Hash"";";

        await using var conn = CreateConnection();
        await conn.ExecuteAsync(sql, model);
    }

    public async Task<UserSecurityQuestion?> GetByUserIdAsync(string userId)
    {
        const string sql = @"
            SELECT ""Id"", ""UserId"", ""Question1"", ""Answer1Hash"", ""Question2"", ""Answer2Hash""
            FROM ""UserSecurityQuestions""
            WHERE ""UserId"" = @UserId;";

        await using var conn = CreateConnection();
        return await conn.QueryFirstOrDefaultAsync<UserSecurityQuestion>(sql, new { UserId = userId });
    }
}