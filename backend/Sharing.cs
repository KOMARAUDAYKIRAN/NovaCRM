using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

[PrimaryKey(nameof(RecordId), nameof(Member))]
public sealed class Grant
{
    public Guid RecordId { get; set; }
    public string Member { get; set; } = "";
    public bool Comment { get; set; }
}

public static class Sharing
{
    public static void Map(RouteGroupBuilder api)
    {
        api.MapGet("/shared", async (CrmDb db, ClaimsPrincipal user) =>
        {
            var me = Records.Owner(user);
            return await (from access in db.Grants
                          join row in db.Entries on access.RecordId equals row.Id
                          where access.Member == me
                          select new { row.Id, row.Name, row.Kind, row.Company, row.Email,
                              row.Stage, row.Amount, access.Comment }).ToListAsync();
        });
        api.MapGet("/shares/{id:guid}", async (Guid id, CrmDb db, ClaimsPrincipal user) =>
        {
            var me = Records.Owner(user);
            return await db.Grants.Where(g => g.RecordId == id &&
                db.Entries.Any(e => e.Id == id && e.Owner == me)).ToListAsync();
        });
        api.MapPut("/shares/{id:guid}/{member}", async Task<IResult>
            (Guid id, string member, bool comment, CrmDb db, ClaimsPrincipal user) =>
        {
            var me = Records.Owner(user);
            if (member == me || !await db.Entries.AnyAsync(e => e.Id == id && e.Owner == me)
                || !await db.Users.AnyAsync(u => u.Id == member)) return Results.NotFound();
            await db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO "Grants" ("RecordId","Member","Comment") VALUES ({id},{member},{comment})
                ON CONFLICT ("RecordId","Member") DO UPDATE SET "Comment"=EXCLUDED."Comment"
                """);
            return Results.NoContent();
        });
        api.MapDelete("/shares/{id:guid}/{member}", async Task<IResult>
            (Guid id, string member, CrmDb db, ClaimsPrincipal user) =>
        {
            var me = Records.Owner(user);
            var removed = await db.Grants.Where(g => g.RecordId == id && g.Member == member &&
                db.Entries.Any(e => e.Id == id && e.Owner == me)).ExecuteDeleteAsync();
            return removed == 1 ? Results.NoContent() : Results.NotFound();
        });
        api.MapPost("/shared/{id:guid}/comment", async Task<IResult>
            (Guid id, Note note, CrmDb db, ClaimsPrincipal user) =>
        {
            if (string.IsNullOrWhiteSpace(note.Text) || note.Text.Length > 500) return Results.BadRequest();
            var me = Records.Owner(user);
            var message = $"Team note ({me}): {note.Text.Trim()}";
            var count = await db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO "History" ("Owner","RecordId","Name","Action","At")
                SELECT e."Owner",e."Id",e."Name",{message},now() FROM "Entries" e
                JOIN "Grants" g ON g."RecordId"=e."Id"
                WHERE e."Id"={id} AND g."Member"={me} AND g."Comment"
                """);
            return count == 1 ? Results.NoContent() : Results.NotFound();
        });
    }
}
