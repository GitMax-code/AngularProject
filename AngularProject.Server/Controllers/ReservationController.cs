using AngularProject.Server.Models;
using AngularProject.Server.Services;
using AngularProject.Server.Hubs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;

namespace AngularProject.Server.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ReservationController : Controller
    {
        private readonly IReservationService reservationService;
        private readonly IHubContext<ReservationHub> _hubContext;//SignalR
        public ReservationController(IReservationService _reservationService, IHubContext<ReservationHub> hubContext) // DI
        {
            reservationService = _reservationService;
            _hubContext = hubContext;
        }

        //[Authorize(Roles ="Admin")]
        //[Authorize(Policy = "BossOnly")]
        [HttpGet("list")]
        public async Task<IActionResult> List()
        {
            try
            {
                var events = await Task.Run(() => reservationService.List());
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
            var paiement = await reservationService.Get(id);
            if (paiement is null) return NotFound();
            return Ok(paiement);
        }

        // POST: api/User
        [HttpPost]
        [AllowAnonymous]
        public async Task<ActionResult<Reservation>> Create([FromBody] Reservation newReservation)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            var created = await reservationService.Create(newReservation);
            
            return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
        }

        // PUT: api/User/5
        [HttpPut("{id:int}")]
        // [Authorize(Roles = "Admin")]
        public async Task<ActionResult<Reservation>> Update(int id, [FromBody] Reservation reservation)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            if (id != reservation.Id) return BadRequest("Id mismatch");

            var updated = await reservationService.Update(reservation);
            if (updated is null) return NotFound();

            return Ok(updated);
        }

        // DELETE: api/User/5
        [HttpDelete("{id:int}")]
        // [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            var existing = await reservationService.Get(id);
            if (existing == null) return NotFound();


            var deleted = await reservationService.Delete(id);
            if (!deleted) return NotFound();

            // ✨ AJOUTER : Notifier que le siège est libéré
            await _hubContext.Clients.All.SendAsync(
                "SeatCancelled",
                existing.EventId,
                existing.SeatId
            );

            return NoContent();
        }

        // ✨ AJOUTER : Endpoint de test pour vérifier SignalR
        [HttpGet("test-signalr")]
        public async Task<ActionResult> TestSignalR()
        {
            // Envoyer une notification de test
            await _hubContext.Clients.All.SendAsync(
                "SeatReserved",
                999,  // eventId de test
                888   // seatId de test
            );

            Console.WriteLine($"📤 [SignalR] Notification de test envoyée (Event 999, Seat 888)");

            return Ok(new
            {
                message = "Notification SignalR envoyée !",
                eventId = 999,
                seatId = 888,
                notification = "SeatReserved"
            });
        }
    }
}
