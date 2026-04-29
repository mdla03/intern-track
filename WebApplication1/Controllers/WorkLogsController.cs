using WebApplication1.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebApplication1.Data;


namespace WebApplication1.Controllers;

[Route("api/[controller]")]
[ApiController]
public class WorkLogsController : ControllerBase
{
    private readonly AppDbContext _context;

    public WorkLogsController(AppDbContext context)
    {
        _context = context;
    }

    // 1. VIEW LOGS (GET)
    [HttpGet]
    public async Task<ActionResult<IEnumerable<WorkLog>>> GetWorkLogs()
    {
        return await _context.WorkLogs
            .OrderByDescending(x => x.StartTime)
            .ToListAsync();
    }

    // 2. LOG HOURS (POST)
    [HttpPost]
    public async Task<ActionResult<WorkLog>> PostWorkLog(WorkLog workLog)
    {
        workLog.Id = 0; // Ensure Postgres generates the ID
        _context.WorkLogs.Add(workLog);
        await _context.SaveChangesAsync();
        return Ok(workLog);
    }

    // 3. EDIT / STOP TIMER (PUT)
    [HttpPut("{id}")]
    public async Task<IActionResult> PutWorkLog(int id, WorkLog workLog)
    {
        if (id != workLog.Id) return BadRequest();
        _context.Entry(workLog).State = EntityState.Modified;
        await _context.SaveChangesAsync();
        return NoContent();
    }

    // 4. DELETE LOG (DELETE)
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteWorkLog(int id)
    {
        var workLog = await _context.WorkLogs.FindAsync(id);
        if (workLog == null) return NotFound();
        _context.WorkLogs.Remove(workLog);
        await _context.SaveChangesAsync();
        return NoContent();
    }

    // 5. TOTAL HOURS WORKED (CUSTOM GET)
    [HttpGet("total")]
    public async Task<ActionResult<double>> GetTotalHours()
    {
        var logs = await _context.WorkLogs.Where(l => l.EndTime != null).ToListAsync();
        // Uses the TotalHours calculated property we made yesterday
        return logs.Sum(l => l.TotalHours); 
    }
}