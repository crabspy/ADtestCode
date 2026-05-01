using Microsoft.AspNetCore.Mvc;
using NoLimits.Data;
using NoLimits.Models;

[ApiController]
[Route("api/[controller]")]
public class PartsController : ControllerBase
{
    private readonly AppDbContext _db;
    public PartsController(AppDbContext db) => _db = db;

    [HttpGet]
    public IActionResult Get() => Ok(_db.Parts);

    [HttpPost]
    public IActionResult Create(Part part)
    {
        _db.Parts.Add(part);
        _db.SaveChanges();
        return Ok(part);
    }

    [HttpDelete("{id}")]
    public IActionResult Delete(int id)
    {
        var part = _db.Parts.Find(id);
        if (part == null) return NotFound();

        _db.Parts.Remove(part);
        _db.SaveChanges();
        return Ok();
    }
}
