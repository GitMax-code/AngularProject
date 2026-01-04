using AngularProject.Server.Models;
using AngularProject.Server.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AngularProject.Server.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class PaiementController : Controller
    {
        private readonly IPaiementService paiementService;
        public PaiementController(IPaiementService _paiementService) // DI
        {
            paiementService = _paiementService;
        }

        //[Authorize(Roles ="Admin")]
        //[Authorize(Policy = "BossOnly")]
        [HttpGet("list")]
        public async Task<IActionResult> List()
        {
            try
            {
                var events = await Task.Run(() => paiementService.List());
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
        public async Task<ActionResult<Paiement>> Get(int id)
        {
            var paiement = await paiementService.Get(id);
            if (paiement is null) return NotFound();
            return Ok(paiement);
        }

        // POST: api/User
        [HttpPost]
        [AllowAnonymous]
        public async Task<ActionResult<Paiement>> Create([FromBody] Paiement newPaiement)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            // TODO: Hash password here (or in service) before saving.
            var created = await paiementService.Create(newPaiement);
            return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
        }

        // PUT: api/User/5
        [HttpPut("{id:int}")]
        // [Authorize(Roles = "Admin")]
        public async Task<ActionResult<Paiement>> Update(int id, [FromBody] Paiement paiement)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            if (id != paiement.Id) return BadRequest("Id mismatch");

            var updated = await paiementService.Update(paiement);
            if (updated is null) return NotFound();
            return Ok(updated);
        }

        // DELETE: api/User/5
        [HttpDelete("{id:int}")]
        // [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            var deleted = await paiementService.Delete(id);
            if (!deleted) return NotFound();
            return NoContent();
        }
    }
}