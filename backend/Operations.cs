using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

public static class Operations
{
    public static void Map(RouteGroupBuilder api)
    {
        api.MapGet("/operations", async (CrmDb db, ClaimsPrincipal user, int? days) =>
        {
            var owner = Records.Owner(user);
            var now = DateTime.UtcNow;
            var cutoff = now.AddDays(-Math.Clamp(days ?? 30,1,365));
            var rows = db.Entries.AsNoTracking().Where(x => x.Owner == owner);
            var report = await rows.Where(x => x.Updated >= cutoff)
                .GroupBy(x => new { x.Kind, x.Stage })
                .Select(g => new { g.Key.Kind, g.Key.Stage, Count = g.Count(), Total = g.Sum(x => x.Amount) })
                .OrderBy(x => x.Kind).ThenBy(x => x.Stage).ToListAsync();
            var pending = await rows.Where(x =>
                (x.Kind == "tickets" && x.Stage != "Resolved") ||
                (x.Kind == "leads" && x.Stage == "Qualified") ||
                (x.Kind == "opportunities" && x.Stage == "Proposal"))
                .Select(x => new { x.Id, x.Name, x.Kind, x.Stage, x.Updated }).ToListAsync();
            var queue = pending.Select(x =>
            {
                var (hours, action) = x.Stage switch {
                    "New" => (4,"Triage ticket"),
                    "In progress" => (24,"Review progress"),
                    "Waiting" => (72,"Check for a reply"),
                    "Qualified" => (24,"Confirm requirements"),
                    _ => (48,"Follow up on proposal")
                };
                var due = x.Updated.AddHours(hours);
                return new { x.Id, x.Kind, x.Name, action, due, overdue = due <= now };
            }).OrderBy(x => x.due).ToList();
            return new { report, queue };
        });
    }
}
