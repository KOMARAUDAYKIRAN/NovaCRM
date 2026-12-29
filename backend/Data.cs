using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;

public sealed class CrmDb(DbContextOptions<CrmDb> options) : IdentityDbContext<IdentityUser>(options)
{
    public DbSet<Grant> Grants => Set<Grant>();
    public DbSet<Activity> History => Set<Activity>();
    public DbSet<Entry> Entries => Set<Entry>();
}
[Index(nameof(Owner), nameof(Kind), nameof(Updated))]
public sealed class Entry
{
    public Guid? AccountId { get; set; }
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string Owner { get; set; }
    [ConcurrencyCheck]
    public required string Kind { get; set; }
    public required string Name { get; set; }
    public string? Email { get; set; }
    public string? Company { get; set; }
    public string? Stage { get; set; }
    public decimal Amount { get; set; }
    public DateTime Updated { get; set; } = DateTime.UtcNow;
}
public record Credentials(string Email, string Password);
public record Edit(string Name, string? Email, string? Company, string? Stage, decimal Amount, Guid? AccountId = null)
{
    public bool Apply(Entry item)
    {
        if (string.IsNullOrWhiteSpace(Name) || Name.Length > 120 || Company?.Length > 120 ||
            Email?.Length > 254 || (!string.IsNullOrWhiteSpace(Email) && !new EmailAddressAttribute().IsValid(Email.Trim())) ||
            Amount is < 0 or > 1000000000 || decimal.Round(Amount, 2) != Amount) return false;
        if (item.Kind == "tickets" && Stage is not ("New" or "In progress" or "Waiting" or "Resolved")) return false;
        if (item.Kind == "leads" && Stage is not ("New" or "Contacted" or "Qualified" or "Lost")) return false;
        if (item.Kind == "opportunities" && Stage is not ("Open" or "Proposal" or "Won" or "Lost")) return false;
        item.AccountId = AccountId;
        item.Name = Name.Trim();
        item.Company = Company?.Trim();
        item.Email = Email?.Trim();
        item.Stage = item.Kind is "leads" or "opportunities" or "tickets" ? Stage : null;
        item.Amount = item.Kind == "opportunities" ? Amount : 0;
        item.Updated = DateTime.UtcNow;
        return true;
    }
}
