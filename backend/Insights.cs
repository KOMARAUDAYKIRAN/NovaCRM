using System.Security.Claims;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;

public static class Insights
{
    private static object Signals(Entry row) => new {
        row.Kind, row.Stage, hasEmail = !string.IsNullOrWhiteSpace(row.Email),
        hasCompany = !string.IsNullOrWhiteSpace(row.Company),
        daysSinceEdit = Math.Max(0, (DateTime.UtcNow - row.Updated).Days)
    };

    public static void Map(RouteGroupBuilder api)
    {
        api.MapGet("/insights", async (CrmDb db, ClaimsPrincipal user, IConfiguration config) =>
        {
            var me = Records.Owner(user);
            var rows = await db.Entries.AsNoTracking().Where(e => e.Owner == me &&
                (e.Kind == "leads" || e.Kind == "contacts")).ToListAsync();
            var groups = rows.Where(e => !string.IsNullOrWhiteSpace(e.Email))
                .GroupBy(e => e.Email!.Trim(), StringComparer.OrdinalIgnoreCase)
                .Where(g => g.Count() > 1).Select(g => new { email = g.Key,
                    matches = g.Select(e => new { e.Name, e.Kind, e.Id }) }).ToList();
            var leads = rows.Where(e => e.Kind == "leads" && e.Stage != "Lost").Select(e =>
            {
                int days = Math.Max(0, (DateTime.UtcNow - e.Updated).Days);
                int score = (e.Stage == "Qualified" ? 60 : e.Stage == "Contacted" ? 35 : 10)
                    + (string.IsNullOrWhiteSpace(e.Email) ? 0 : 20)
                    + (string.IsNullOrWhiteSpace(e.Company) ? 0 : 10) + (days <= 7 ? 10 : 0);
                string next = e.Stage switch {
                    "Qualified" => "Confirm requirements and discuss a proposal",
                    "Contacted" => "Check for a reply and agree on next steps",
                    _ => "Review fit and identify a suitable introduction"
                };
                return new { e.Id, e.Name, e.Stage, e.Company, score, days, next };
            }).OrderByDescending(x => x.score).ThenByDescending(x => x.days).ToList();
            return new { leads, duplicates = groups, stale = leads.Count(x => x.days >= 14),
                ai = !string.IsNullOrWhiteSpace(config["CRM_AI_URL"]) && !string.IsNullOrWhiteSpace(config["CRM_AI_MODEL"]) };
        });

        api.MapPost("/advice/{id:guid}", async Task<IResult> (Guid id, CrmDb db,
            ClaimsPrincipal user, IConfiguration config, IHttpClientFactory clients) =>
        {
            var me = Records.Owner(user);
            var row = await db.Entries.SingleOrDefaultAsync(x => x.Owner == me && x.Id == id);
            if (row == null) return Results.NotFound();
            var model = config["CRM_AI_MODEL"];
            if (!Uri.TryCreate(config["CRM_AI_URL"], UriKind.Absolute, out var url) ||
                url.Scheme != "https" || string.IsNullOrWhiteSpace(model)) return Results.StatusCode(503);
            try
            {
                var client = clients.CreateClient("advice");
                client.MaxResponseContentBufferSize = 65536;
                if (!string.IsNullOrWhiteSpace(config["CRM_AI_KEY"]))
                    client.DefaultRequestHeaders.Authorization = new("Bearer", config["CRM_AI_KEY"]);
                var content = "Based only on these CRM signals, provide a brief summary and one suggested next step. For active leads include a priority score 0-100 with a reason, not a probability. Never invent facts. " + JsonSerializer.Serialize(Signals(row));
                using var response = await client.PostAsJsonAsync(url, new {
                    model, messages = new[] { new { role = "user", content } }
                });
                response.EnsureSuccessStatusCode();
                var json = await response.Content.ReadFromJsonAsync<JsonElement>();
                var advice = json.GetProperty("choices")[0].GetProperty("message").GetProperty("content").GetString();
                if (!string.IsNullOrWhiteSpace(advice) && advice.Length <= 4000) return Results.Ok(new { advice });
            }
            catch (Exception ex) when (ex is HttpRequestException or JsonException or InvalidOperationException
                or TaskCanceledException or KeyNotFoundException or IndexOutOfRangeException or FormatException) {}
            return Results.StatusCode(502);
        });
    }
}
