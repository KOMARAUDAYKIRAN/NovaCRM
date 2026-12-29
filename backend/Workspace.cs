using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

public record Note(string Text);
public sealed class Activity
{
    public long Id { get; set; }
    public string Owner { get; set; } = "";
    public Guid RecordId { get; set; }
    public string Name { get; set; } = "";
    public string Action { get; set; } = "";
    public DateTime At { get; set; }
}

public static class Workspace
{
    public static async Task Initialize(CrmDb db)
    {
        await db.Database.EnsureCreatedAsync();
        await using var tx = await db.Database.BeginTransactionAsync();
        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS "QueueRules" ("Owner" text NOT NULL, "Stage" text NOT NULL,
              "Hours" integer NOT NULL, "Enabled" boolean NOT NULL, PRIMARY KEY ("Owner","Stage"));
            CREATE TABLE IF NOT EXISTS "Grants" ("RecordId" uuid NOT NULL, "Member" text NOT NULL,
              "Comment" boolean NOT NULL, PRIMARY KEY ("RecordId","Member"));
            DO $$ BEGIN
              IF NOT EXISTS (SELECT FROM pg_constraint WHERE conname='crm_grant_fk' AND conrelid='"Grants"'::regclass) THEN
                ALTER TABLE "Grants" ADD CONSTRAINT crm_grant_fk FOREIGN KEY ("RecordId") REFERENCES "Entries" ("Id") ON DELETE CASCADE;
              END IF;
            END $$;
            CREATE INDEX IF NOT EXISTS crm_member ON "Grants" ("Member");
            ALTER TABLE "Entries" ADD COLUMN IF NOT EXISTS "AccountId" uuid;
            DO $$ BEGIN
              IF NOT EXISTS (SELECT FROM pg_constraint WHERE conname='crm_account_fk'
                  AND conrelid='"Entries"'::regclass) THEN
                ALTER TABLE "Entries" ADD CONSTRAINT crm_account_fk FOREIGN KEY ("AccountId")
                  REFERENCES "Entries" ("Id") ON DELETE RESTRICT;
              END IF;
            END $$;
            CREATE INDEX IF NOT EXISTS crm_link ON "Entries" ("AccountId");
            CREATE TABLE IF NOT EXISTS "History" (
              "Id" bigserial PRIMARY KEY, "Owner" text NOT NULL, "RecordId" uuid NOT NULL,
              "Name" text NOT NULL, "Action" text NOT NULL, "At" timestamptz NOT NULL);
            CREATE INDEX IF NOT EXISTS crm_history ON "History" ("Owner","Id" DESC);
            CREATE OR REPLACE FUNCTION crm_audit() RETURNS trigger LANGUAGE plpgsql AS $$
            DECLARE item "Entries"%ROWTYPE; label text;
            BEGIN
              IF TG_OP='DELETE' THEN item:=OLD; label:='Deleted';
              ELSE
                item:=NEW;
                IF TG_OP='INSERT' THEN label:='Created';
                ELSIF OLD."Kind"<>NEW."Kind" THEN label:='Converted lead to opportunity';
                  DELETE FROM "Grants" WHERE "RecordId"=NEW."Id";
                ELSIF OLD."Stage" IS DISTINCT FROM NEW."Stage" THEN
                  label:=concat('Stage changed from ',OLD."Stage",' to ',NEW."Stage");
                ELSE label:='Updated'; END IF;
              END IF;
              INSERT INTO "History" ("Owner","RecordId","Name","Action","At")
                VALUES(item."Owner",item."Id",item."Name",label,clock_timestamp());
              RETURN NULL;
            END $$;
            CREATE OR REPLACE TRIGGER crm_change AFTER INSERT OR UPDATE OR DELETE ON "Entries"
              FOR EACH ROW EXECUTE FUNCTION crm_audit();
            """);
        await tx.CommitAsync();
    }

    public static void Map(RouteGroupBuilder api)
    {
        api.MapGet("/history", async (Guid? recordId, CrmDb db, ClaimsPrincipal user) =>
        {
            var owner = Records.Owner(user);
            var events = db.History.Where(x => x.Owner == owner);
            if (recordId.HasValue) events = events.Where(x => x.RecordId == recordId.Value);
            return await events.OrderByDescending(x => x.Id).Take(100).ToListAsync();
        });
        api.MapPost("/history/{id:guid}", async Task<IResult> (Guid id, Note note, CrmDb db, ClaimsPrincipal user) =>
        {
            if (string.IsNullOrWhiteSpace(note.Text) || note.Text.Length > 500) return Results.BadRequest();
            var owner = Records.Owner(user);
            var row = await db.Entries.SingleOrDefaultAsync(x => x.Owner == owner && x.Id == id);
            if (row == null) return Results.NotFound();
            db.History.Add(new Activity { Owner=owner, RecordId=id, Name=row.Name,
                Action="Note: " + note.Text.Trim(), At=DateTime.UtcNow });
            await db.SaveChangesAsync();
            return Results.NoContent();
        });
    }
}
