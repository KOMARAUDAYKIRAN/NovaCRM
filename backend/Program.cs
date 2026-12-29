using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.RateLimiting;
using System.Security.Claims;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<CrmDb>(o => o.UseNpgsql(
    builder.Configuration.GetConnectionString("Crm") ?? throw new InvalidOperationException("Set ConnectionStrings__Crm")));
builder.Services.AddIdentity<IdentityUser, IdentityRole>(o =>
{
    o.User.RequireUniqueEmail = true;
    o.Password.RequiredLength = 12;
}).AddEntityFrameworkStores<CrmDb>();
builder.Services.ConfigureApplicationCookie(o =>
{
    o.Cookie.SameSite = SameSiteMode.Strict;
    o.Cookie.HttpOnly = true;
    o.Cookie.SecurePolicy = builder.Environment.IsDevelopment() ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
    o.Events.OnRedirectToLogin = c => { c.Response.StatusCode = 401; return Task.CompletedTask; };
    o.Events.OnRedirectToAccessDenied = c => { c.Response.StatusCode = 403; return Task.CompletedTask; };
});
builder.Services.AddAuthorization();
builder.Services.AddHttpClient("dataverse", c => c.Timeout = TimeSpan.FromSeconds(15)).ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false });
builder.Services.AddHttpClient("advice", client => client.Timeout = TimeSpan.FromSeconds(20)).ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false });
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = 429;
    o.AddFixedWindowLimiter("auth", l => { l.PermitLimit = 40; l.Window = TimeSpan.FromMinutes(1); });
});
var app = builder.Build();
using (var scope = app.Services.CreateScope())
    await Workspace.Initialize(scope.ServiceProvider.GetRequiredService<CrmDb>());

app.UseDefaultFiles();
app.UseStaticFiles();
app.UseRouting();
app.UseRateLimiter();
app.Use(async (ctx, next) =>
{
    if (ctx.Request.Path.StartsWithSegments("/api"))
    {
        ctx.Response.Headers["Cache-Control"] = "no-store";
        // Same-origin requests only. Do not enable cross-origin access to this header.
        if (!HttpMethods.IsGet(ctx.Request.Method) && ctx.Request.Headers["X-Nova"] != "1")
        {
            ctx.Response.StatusCode = 403;
            return;
        }
    }
    await next();
});
app.UseAuthentication();
var viewers = (builder.Configuration["CRM_VIEWERS"] ?? "").Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
app.Use(async (ctx, next) =>
{
    if (ctx.User.Identity is ClaimsIdentity { IsAuthenticated: true } identity)
    {
        var role = viewers.Contains(identity.Name, StringComparer.OrdinalIgnoreCase) ? "Viewer" : "Editor";
        identity.AddClaim(new Claim(ClaimTypes.Role, role));
    }
    await next();
});
app.UseAuthorization();
app.MapGet("/health", () => Results.Ok());
app.MapGet("/ready", async Task<IResult> (CrmDb db) => await db.Database.CanConnectAsync() ? Results.Ok() : Results.StatusCode(503));
app.MapPost("/api/register", async Task<IResult> (Credentials input, UserManager<IdentityUser> users) =>
{
    if (!builder.Environment.IsDevelopment() && builder.Configuration["ALLOW_REGISTRATION"] != "true") return Results.StatusCode(403);
    if (string.IsNullOrWhiteSpace(input.Email) || string.IsNullOrEmpty(input.Password) || input.Password.Length > 256)
        return Results.BadRequest();
    var email = input.Email.Trim();
    var result = await users.CreateAsync(new IdentityUser { UserName = email, Email = email }, input.Password);
    return result.Succeeded ? Results.NoContent() : Results.BadRequest();
}).RequireRateLimiting("auth");
app.MapPost("/api/login", async Task<IResult> (Credentials input, SignInManager<IdentityUser> signIn) =>
{
    if (string.IsNullOrWhiteSpace(input.Email) || string.IsNullOrEmpty(input.Password) || input.Password.Length > 256)
        return Results.Unauthorized();
    var result = await signIn.PasswordSignInAsync(input.Email.Trim(), input.Password, false, true);
    return result.Succeeded ? Results.NoContent() : Results.Unauthorized();
}).RequireRateLimiting("auth");
var api = app.MapGroup("/api").RequireAuthorization(policy =>
    policy.RequireAuthenticatedUser().RequireAssertion(context =>
        context.User.IsInRole("Editor") ||
        context.Resource is HttpContext http && HttpMethods.IsGet(http.Request.Method)));
app.MapPost("/api/logout", async (SignInManager<IdentityUser> signIn) => await signIn.SignOutAsync()).RequireAuthorization();
api.MapGet("/me", (ClaimsPrincipal user, IConfiguration config) => new { ai = !string.IsNullOrWhiteSpace(config["CRM_AI_URL"]) && !string.IsNullOrWhiteSpace(config["CRM_AI_MODEL"]), memberId = Records.Owner(user), email = user.Identity!.Name, canEdit = user.IsInRole("Editor") });
Records.Map(api);
Sales.Map(api);
Workspace.Map(api);
Sharing.Map(api);
Insights.Map(api);
Dataverse.Map(api);
Operations.Map(api);
Preferences.Map(api);
app.Run();
