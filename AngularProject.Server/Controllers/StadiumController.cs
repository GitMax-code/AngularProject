using AngularProject.Server.Models;
using AngularProject.Server.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AngularProject.Server.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class StadiumController : ControllerBase
    {

        private readonly IStadiumService stadiumService;
        public StadiumController(IStadiumService _stadiumService) // DI
        {
            stadiumService = _stadiumService;
        }

        //[Authorize(Roles ="Admin")]
        //[Authorize(Policy = "BossOnly")]
        [HttpGet("list")]
        public async Task<IActionResult> List()
        {
            try
            {
                var stadiums = await Task.Run(() => stadiumService.List());
                return Ok(stadiums);
            }
            catch (ArgumentException ex)
            {
                return StatusCode((int)System.Net.HttpStatusCode.InternalServerError, ex.Message);

            }
        }

        // GET: api/User/5
        [HttpGet("{id:int}")]
        // [Authorize(Roles = "Admin, Standard")]
        public async Task<ActionResult<Stadium>> Get(int id)
        {
            var stadium = await stadiumService.Get(id);
            if (stadium is null) return NotFound();
            return Ok(stadium);
        }

        // POST: api/User
        [HttpPost]
        [Authorize(Roles = "Admin")]
        [AllowAnonymous]
        public async Task<ActionResult<Stadium>> Create([FromBody] Stadium newStadium)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            // TODO: Hash password here (or in service) before saving.
            var created = await stadiumService.Create(newStadium);
            return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
        }

        // PUT: api/User/5
        [HttpPut("{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<Stadium>> Update(int id, [FromBody] Stadium stadium)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            if (id != stadium.Id) return BadRequest("Id mismatch");

            var updated = await stadiumService.Update(stadium);
            if (updated is null) return NotFound();
            return Ok(updated);
        }

        // DELETE: api/User/5
        [HttpDelete("{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            var deleted = await stadiumService.Delete(id);
            if (!deleted) return NotFound();
            return NoContent();
        }
    }
}
