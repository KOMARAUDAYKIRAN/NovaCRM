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
            var rules = await Preferences.Rules(db, owner);
            var queue = pending.Where(x => x.Stage != null && rules.TryGetValue(x.Stage, out var rule) && rule.Enabled).Select(x =>
            {
                var action = x.Stage switch {
                    "New" => "Triage ticket",
                    "In progress" => "Review progress",
                    "Waiting" => "Check for a reply",
                    "Qualified" => "Confirm requirements",
                    _ => "Follow up on proposal"
                };
                var due = x.Updated.AddHours(rules[x.Stage!].Hours);
                return new { x.Id, x.Kind, x.Name, action, due, overdue = due <= now };
            }).OrderBy(x => x.due).ToList();
            return new { report, queue };
        });
    }
}
