using AngularProject.Server.Models;
using AngularProject.Server.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AngularProject.Server.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class EventController : ControllerBase
    {
        private readonly IEventService eventService;
        public EventController(IEventService _eventService) // DI
        {
            eventService = _eventService;
        }

        //[Authorize(Roles ="Admin")]
        //[Authorize(Policy = "BossOnly")]
        [HttpGet("list")]
        public async Task<IActionResult> List()
        {
            try
            {
                var events = await Task.Run(() => eventService.List());
                return Ok(events);
            }
            catch (ArgumentException ex)
            {
                return StatusCode((int)System.Net.HttpStatusCode.InternalServerError, ex.Message);

            }
        }


        // GET: api/User/5
        [HttpGet("{id:int}")]
        // [Authorize(Roles = "Admin, Standard")]
        public async Task<ActionResult<Event>> Get(int id)
        {
            var _event = await eventService.Get(id);
            if (_event is null) return NotFound();
            return Ok(_event); // zizi
        }

        // POST: api/User
        [HttpPost]
        [Authorize(Roles = "Admin")]
        [AllowAnonymous]
        public async Task<ActionResult<Event>> Create([FromBody] Event newEvent)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            // TODO: Hash password here (or in service) before saving.
            var created = await eventService.Create(newEvent);
            return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
        }

        // PUT: api/User/5
        [Authorize(Roles = "Admin")]
        [HttpPut("{id:int}")]
        // [Authorize(Roles = "Admin")]
        public async Task<ActionResult<Event>> Update(int id, [FromBody] Event _event)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            if (id != _event.Id) return BadRequest("Id mismatch");

            var updated = await eventService.Update(_event);
            if (updated is null) return NotFound();
            return Ok(updated);
        }

        // DELETE: api/User/5
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id:int}")]
        // [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            var deleted = await eventService.Delete(id);
            if (!deleted) return NotFound();
            return NoContent();
        }
    }
}
