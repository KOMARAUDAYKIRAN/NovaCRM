using System.Security.Claims;
using System.Text.Json;

public record Preview(string Name, string? Email);
public static class Dataverse
{
    public static void Map(RouteGroupBuilder api)
    {
        api.MapGet("/dataverse/{kind}", async Task<IResult> (string kind, IConfiguration config,
            ClaimsPrincipal user, IHttpClientFactory clients, CancellationToken ct) =>
        {
            if (Records.Owner(user) != config["DV_MEMBER"]) return Results.NotFound();
            if (kind is not ("accounts" or "contacts" or "leads")) return Results.BadRequest();
            try
            {
                return Results.Ok(await Fetch(clients.CreateClient("dataverse"), config, kind, ct));
            }
            catch (Exception e) when (e is HttpRequestException or JsonException or InvalidOperationException
                or KeyNotFoundException or OperationCanceledException or FormatException)
            {
                return Results.Problem(statusCode:502, detail:"Check Dataverse configuration and table permissions.");
            }
        });
    }

    public static async Task<List<Preview>> Fetch(HttpClient client, IConfiguration config,
        string kind, CancellationToken ct)
    {
        var name = kind switch {
            "accounts" => "name", "contacts" or "leads" => "fullname",
            _ => throw new InvalidOperationException()
        };
        if (!Guid.TryParse(config["DV_TENANT"],out var tenant) ||
            !Guid.TryParse(config["DV_CLIENT"],out var app) ||
            string.IsNullOrWhiteSpace(config["DV_SECRET"]) ||
            !Uri.TryCreate(config["DV_URL"],UriKind.Absolute,out var org) ||
            org.Scheme != "https" || !org.IsDefaultPort || org.UserInfo != "" ||
            !org.Host.EndsWith(".dynamics.com", StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException();
        var origin = "https://" + org.Host;
        using var form = new FormUrlEncodedContent(new Dictionary<string,string> {
            ["grant_type"]="client_credentials", ["client_id"]=app.ToString(),
            ["client_secret"]=config["DV_SECRET"]!, ["scope"]=origin+"/.default"
        });
        using var token = await client.PostAsync($"https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token",form,ct);
        token.EnsureSuccessStatusCode();
        var auth = await token.Content.ReadFromJsonAsync<JsonElement>(ct);
        using var request = new HttpRequestMessage(HttpMethod.Get,
            $"{origin}/api/data/v9.2/{kind}?$select={name},emailaddress1&$top=25");
        request.Headers.Authorization = new("Bearer",auth.GetProperty("access_token").GetString());
        request.Headers.Accept.ParseAdd("application/json");
        using var response = await client.SendAsync(request,ct);
        response.EnsureSuccessStatusCode();
        var data = await response.Content.ReadFromJsonAsync<JsonElement>(ct);
        return data.GetProperty("value").EnumerateArray().Take(25).Select(row =>
            new Preview(row.TryGetProperty(name,out var n) ? n.GetString() ?? "Unnamed" : "Unnamed",
                row.TryGetProperty("emailaddress1",out var email) ? email.GetString() : null)).ToList();
    }
}
