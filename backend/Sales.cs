using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

public record Conversion(decimal? Amount);

public static class Sales
{
    public static void Map(RouteGroupBuilder api)
    {
        api.MapGet("/dashboard/summary", async (ClaimsPrincipal user, CrmDb db) =>
        {
            var owner = Records.Owner(user);
            return await db.Entries.Where(e => e.Owner == owner)
                .GroupBy(e => new { e.Kind, e.Stage })
                .Select(g => new { g.Key.Kind, g.Key.Stage, Count = g.Count(), Amount = g.Sum(e => e.Amount) })
                .ToListAsync();
        });

        api.MapPost("/leads/{id:guid}/convert", async Task<IResult>
            (Guid id, Conversion input, ClaimsPrincipal user, CrmDb db) =>
        {
            if (input.Amount is not decimal amount || amount is < 0 or > 1000000000 ||
                decimal.Round(amount, 2) != amount) return Results.BadRequest();
            var owner = Records.Owner(user);
            var lead = db.Entries.Where(e => e.Id == id && e.Owner == owner && e.Kind == "leads");
            // Atomically move the existing record. Concurrent retries cannot create extra deals.
            var changed = await lead.Where(e => e.Stage == "Qualified").ExecuteUpdateAsync(s => s
                .SetProperty(e => e.Kind, "opportunities")
                .SetProperty(e => e.Stage, "Open")
                .SetProperty(e => e.Amount, amount)
                .SetProperty(e => e.Updated, DateTime.UtcNow));
            if (changed == 1) return Results.Ok(new { id });
            return await lead.AnyAsync() ? Results.Conflict() : Results.NotFound();
        });
    }
}
