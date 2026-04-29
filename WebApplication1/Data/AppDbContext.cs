using Microsoft.EntityFrameworkCore;
using WebApplication1.Models; 

namespace WebApplication1.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    // This creates the "WorkLogs" table in your database
    public DbSet<WorkLog> WorkLogs { get; set; }
    
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // This tells Postgres to use 'timestamp with time zone' for all DateTimes
        // and ensures .NET handles the conversion correctly.
        base.OnModelCreating(modelBuilder);
    
        foreach (var entityType in modelBuilder.Model.GetEntityTypes())
        {
            var properties = entityType.GetProperties()
                .Where(p => p.ClrType == typeof(DateTime) || p.ClrType == typeof(DateTime?));
            
            foreach (var property in properties)
            {
                property.SetColumnType("timestamp with time zone");
            }
        }
    }

}