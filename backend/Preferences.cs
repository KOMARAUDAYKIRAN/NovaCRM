using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

public record Rule(string Stage, int Hours, bool Enabled);
public static class Preferences
{
    private static readonly Rule[] Defaults = [
        new("New",4,true), new("In progress",24,true), new("Waiting",72,true),
        new("Qualified",24,true), new("Proposal",48,true)
    ];

    public static async Task<Dictionary<string, Rule>> Rules(CrmDb db, string owner)
    {
        var rules = Defaults.ToDictionary(x => x.Stage);
        var saved = await db.Database.SqlQuery<Rule>($"""
            SELECT "Stage","Hours","Enabled" FROM "QueueRules" WHERE "Owner"={owner}
            """).ToListAsync();
        foreach (var rule in saved) rules[rule.Stage] = rule;
        return rules;
    }

    public static void Map(RouteGroupBuilder api)
    {
        api.MapGet("/workflows", async (CrmDb db, ClaimsPrincipal user) =>
            (await Rules(db, Records.Owner(user))).Values.ToArray());
        api.MapPut("/workflows", async Task<IResult> (Rule rule, CrmDb db, ClaimsPrincipal user) =>
        {
            if (!Defaults.Any(x => x.Stage == rule.Stage) || rule.Hours is < 1 or > 8760)
                return Results.BadRequest();
            var owner = Records.Owner(user);
            await db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO "QueueRules" ("Owner","Stage","Hours","Enabled")
                VALUES ({owner},{rule.Stage},{rule.Hours},{rule.Enabled})
                ON CONFLICT ("Owner","Stage") DO UPDATE SET
                  "Hours"=EXCLUDED."Hours","Enabled"=EXCLUDED."Enabled"
                """);
            return Results.NoContent();
        });
        api.MapGet("/profile/{id:guid}", async Task<IResult> (Guid id, CrmDb db, ClaimsPrincipal user) =>
        {
            var owner = Records.Owner(user);
            var rows = db.Entries.AsNoTracking().Where(x => x.Owner == owner);
            var person = await rows.SingleOrDefaultAsync(x => x.Id == id &&
                (x.Kind == "accounts" || x.Kind == "contacts"));
            if (person == null) return Results.NotFound();
            var links = await rows.Where(x => x.AccountId == id || x.Id == person.AccountId)
                .OrderBy(x => x.Name).Select(x => new { x.Id, x.Kind, x.Name, x.Email }).ToArrayAsync();
            return Results.Ok(new { person, links });
        });
    }
}
