namespace WebApplication1.Models;

public class WorkLog
{
    public int Id { get; set; }
    public string TaskName { get; set; } = string.Empty;
    public DateTime StartTime { get; set; }
    public DateTime? EndTime { get; set; }
    
    public bool IsPaused { get; set; } = false;
    public double AccumulatedHours { get; set; } = 0;

    
    // public double TotalHours => EndTime.HasValue 
    //     ? (EndTime.Value - StartTime).TotalHours 
    //     : (DateTime.UtcNow - StartTime).TotalHours; 
    
    // public double TotalHours
    // {
    //     get
    //     {
    //         if (!EndTime.HasValue) return 0;
    //     
    //         // Use TotalHours and ensure we aren't getting negative numbers 
    //         // by taking the absolute value if things are slightly off.
    //         var duration = EndTime.Value - StartTime;
    //         return Math.Max(0, duration.TotalHours);
    //     }
    // }
    
    public double TotalHours => EndTime.HasValue 
        ? AccumulatedHours + (IsPaused ? 0 : (EndTime.Value - StartTime).TotalHours)
        : AccumulatedHours; // Note: We'll calculate "live" time in React
}
