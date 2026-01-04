using AngularProject.Server.Models;
using AngularProject.Server.Hubs;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.SignalR;

namespace AngularProject.Server.Services
{
    public class SeatService : ISeatService
    {
        private readonly ProjectDbContext _context;
        private readonly IHubContext<ReservationHub> _hubContext;

        public SeatService(ProjectDbContext context, IHubContext<ReservationHub> hubContext)
        {
            _context = context;
            _hubContext = hubContext;
        }

        public async Task<IEnumerable<Seat>> List()
        {
            return await _context.Seats.ToListAsync();
        }

        public async Task<Seat?> Get(int id)
        {
            return await _context.Seats.FindAsync(id);
        }

        public async Task<Seat> Create(Seat seat)
        {
            _context.Seats.Add(seat);
            await _context.SaveChangesAsync();
            return seat;
        }

        public async Task<Seat?> Update(Seat seat)
        {
            var existingSeat = await _context.Seats.FindAsync(seat.Id);
            if (existingSeat == null)
                return null;

            // Sauvegarder l'ancien état pour détecter les changements
            var oldState = existingSeat.state;

            existingSeat.number = seat.number;
            existingSeat.range = seat.range;
            existingSeat.state = seat.state;
            existingSeat.price = seat.price;
            existingSeat.EventId = seat.EventId;

            await _context.SaveChangesAsync();

            // Envoyer des notifications SignalR en fonction du changement d'état
            if (oldState != seat.state)
            {
                Console.WriteLine($"[SeatService] Changement d'état: {oldState} → {seat.state} (Siège {seat.Id}, Event {seat.EventId})");

                switch (seat.state.ToLower())
                {
                    case "reserved":
                        await _hubContext.Clients.All.SendAsync("SeatReserved", seat.EventId, seat.Id);
                        Console.WriteLine($"[SignalR] SeatReserved envoyé: Event {seat.EventId}, Seat {seat.Id}");
                        break;

                    case "paid":
                        await _hubContext.Clients.All.SendAsync("SeatPaid", seat.EventId, seat.Id);
                        Console.WriteLine($"[SignalR] SeatPaid envoyé: Event {seat.EventId}, Seat {seat.Id}");
                        break;

                    case "available":
                        // Si le siège redevient disponible (annulation)
                        if (oldState == "reserved" || oldState == "paid")
                        {
                            await _hubContext.Clients.All.SendAsync("SeatCancelled", seat.EventId, seat.Id);
                            Console.WriteLine($"[SignalR] SeatCancelled envoyé: Event {seat.EventId}, Seat {seat.Id}");
                        }
                        break;
                }
            }

            return existingSeat;
        }

        public async Task<bool> Delete(int id)
        {
            var seat = await _context.Seats.FindAsync(id);
            if (seat == null)
                return false;

            _context.Seats.Remove(seat);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
