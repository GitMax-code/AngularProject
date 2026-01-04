using AngularProject.Server.Models;
using Microsoft.EntityFrameworkCore;

namespace AngularProject.Server.Services
{
    public class ReservationService : IReservationService
    {
        private readonly ProjectDbContext _context;

        public ReservationService(ProjectDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<Reservation>> List()
        {
            return await _context.Reservations.ToListAsync();
        }

        public async Task<Reservation?> Get(int id)
        {
            return await _context.Reservations.FindAsync(id);
        }

        public async Task<Reservation> Create(Reservation reservation)
        {
            _context.Reservations.Add(reservation);
            await _context.SaveChangesAsync();
            return reservation;
        }

        public async Task<Reservation?> Update(Reservation reservation)
        {
            var existingReservation = await _context.Reservations.FindAsync(reservation.Id);
            if (existingReservation == null)
                return null;

            existingReservation.Date = reservation.Date;
            existingReservation.state = reservation.state;  
            existingReservation.UserId = reservation.UserId;
            existingReservation.SeatId = reservation.SeatId;
            existingReservation.EventId = reservation.EventId;


            await _context.SaveChangesAsync();
            return existingReservation;
        }

        public async Task<bool> Delete(int id)
        {
            var reservation = await _context.Reservations.FindAsync(id);
            if (reservation == null)
                return false;

            _context.Reservations.Remove(reservation);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
