using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

public static class Records
{
    internal static string Owner(ClaimsPrincipal user) => user.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new UnauthorizedAccessException();

    public static void Map(RouteGroupBuilder api)
    {
        foreach (var kind in new[] { "accounts", "contacts", "leads", "opportunities", "tickets" })
        {
            var group = api.MapGroup("/" + kind);
            IQueryable<Entry> Owned(CrmDb db, ClaimsPrincipal user)
            {
                var owner = Owner(user);
                return db.Entries.Where(r => r.Kind == kind && r.Owner == owner);
            }
            async Task<bool> ValidLink(Edit input, CrmDb db, ClaimsPrincipal user)
            {
                if (input.AccountId == null) return true;
                var owner = Owner(user);
                return kind == "contacts" && await db.Entries.AnyAsync(x =>
                    x.Id == input.AccountId && x.Kind == "accounts" && x.Owner == owner);
            }
            group.MapPost("/import", async Task<IResult> (Edit[] inputs, CrmDb db, ClaimsPrincipal user) =>
            {
                if (inputs.Length is < 1 or > 500) return Results.BadRequest();
                foreach (var input in inputs)
                {
                    var row = new Entry { Owner = Owner(user), Name = "", Kind = kind };
                    if (input == null || !input.Apply(row) || !await ValidLink(input, db, user))
                        return Results.BadRequest();
                    db.Add(row);
                }
                try { await db.SaveChangesAsync(); }
                catch (DbUpdateException) { return Results.Conflict(); }
                return Results.Ok(new { imported = inputs.Length });
            });
            group.MapGet("", async (CrmDb db, ClaimsPrincipal user, string? q, int? page) =>
            {
                var rows = Owned(db, user);
                if (!string.IsNullOrWhiteSpace(q))
                {
                    var term = q.Trim().ToLowerInvariant();
                    rows = rows.Where(r => r.Name.ToLower().Contains(term) ||
                        (r.Company != null && r.Company.ToLower().Contains(term)) ||
                        (r.Email != null && r.Email.ToLower().Contains(term)));
                }
                var total = await rows.CountAsync();
                var items = await rows.OrderByDescending(r => r.Updated).ThenBy(r => r.Id)
                    .Skip((Math.Clamp(page ?? 1, 1, 1000000) - 1) * 25).Take(25).ToListAsync();
                return new { total, items };
            });
            group.MapGet("/{id:guid}", async Task<IResult> (Guid id, CrmDb db, ClaimsPrincipal user) =>
                await Owned(db, user).SingleOrDefaultAsync(r => r.Id == id) is Entry row ? Results.Ok(row) : Results.NotFound());
            group.MapPost("", async Task<IResult> (Edit input, CrmDb db, ClaimsPrincipal user) =>
            {
                var row = new Entry { Name = "", Kind = kind, Owner = Owner(user) };
                if (!input.Apply(row) || !await ValidLink(input, db, user)) return Results.BadRequest();
                db.Add(row);
                try { await db.SaveChangesAsync(); }
                catch (DbUpdateException) { return Results.Conflict(); }
                return Results.Created($"/api/{kind}/{row.Id}", row);
            });
            group.MapPut("/{id:guid}", async Task<IResult> (Guid id, Edit input, CrmDb db, ClaimsPrincipal user) =>
            {
                var row = await Owned(db, user).SingleOrDefaultAsync(r => r.Id == id);
                if (row == null) return Results.NotFound();
                if (!input.Apply(row) || !await ValidLink(input, db, user)) return Results.BadRequest();
                try { await db.SaveChangesAsync(); }
                catch (DbUpdateException) { return Results.Conflict(); }
                return Results.Ok(row);
            });
            group.MapDelete("/{id:guid}", async Task<IResult> (Guid id, CrmDb db, ClaimsPrincipal user) =>
            {
                int count;
                try { count = await Owned(db, user).Where(r => r.Id == id).ExecuteDeleteAsync(); }
                catch (Npgsql.PostgresException ex) when (ex.SqlState == "23503") { return Results.Conflict(); }
                return count == 0 ? Results.NotFound() : Results.NoContent();
            });
        }
    }
}
