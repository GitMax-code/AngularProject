using AngularProject.Server.Models;
using AngularProject.Server.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AngularProject.Server.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class SeatController : ControllerBase
    {
        private readonly ISeatService seatService;


        public SeatController(ISeatService _seatService) // DI
        {
            seatService = _seatService;
        }

        //[Authorize(Roles ="Admin")]
        //[Authorize(Policy = "BossOnly")]
        [HttpGet("list")]
        public async Task<IActionResult> List()
        {
            try
            {
                var seats = await Task.Run(() => seatService.List());
                return Ok(seats);
            }
            catch (ArgumentException ex)
            {
                return StatusCode((int)System.Net.HttpStatusCode.InternalServerError, ex.Message);

            }
        }

        // GET: api/User/5
        [HttpGet("{id:int}")]
        // [Authorize(Roles = "Admin, Standard")]
        public async Task<ActionResult<Seat>> Get(int id)
        {
            var seat = await seatService.Get(id);
            if (seat is null) return NotFound();
            return Ok(seat);
        }

        // POST: api/User
        [HttpPost]
        [AllowAnonymous]
        public async Task<ActionResult<Seat>> Create([FromBody] Seat newSeat)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            // TODO: Hash password here (or in service) before saving.
            var created = await seatService.Create(newSeat);
            return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
        }

        // PUT: api/User/5
        [HttpPut("{id:int}")]
        // [Authorize(Roles = "Admin")]
        public async Task<ActionResult<Seat>> Update(int id, [FromBody] Seat seat)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            if (id != seat.Id) return BadRequest("Id mismatch");

            var updated = await seatService.Update(seat);
            if (updated is null) return NotFound();
            return Ok(updated);
        }

        // DELETE: api/User/5
        [HttpDelete("{id:int}")]
        // [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            var deleted = await seatService.Delete(id);
            if (!deleted) return NotFound();
            return NoContent();
        }
    }
}
