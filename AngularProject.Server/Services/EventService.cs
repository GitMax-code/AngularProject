using AngularProject.Server.Models;
using Microsoft.EntityFrameworkCore;

namespace AngularProject.Server.Services
{
    public class EventService : IEventService
    {
        private readonly ProjectDbContext _context;

        public EventService(ProjectDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<Event>> List()
        {
            //return await _context.Events.ToListAsync();
            return await _context.Events.Include(e => e.Stadium).ToListAsync();
        }

        public async Task<Event?> Get(int id)
        {
            return await _context.Events.FindAsync(id);
        }

        public async Task<Event> Create(Event _event)
        {
            /*
             _context.Events.Add(_event);
             await _context.SaveChangesAsync();
             return _event;
            */
            // ⚠️ Do NOT assign newEvent.Id manually

            // Optional: make sure the referenced Stadium exists
            var stadium = await _context.Stadiums.FindAsync(_event.StadiumId);
            if (stadium == null)
                throw new ArgumentException($"Stadium with ID {_event.StadiumId} not found.");

            // Attach only the foreign key, not the whole object
            _event.Stadium = null;

            _context.Events.Add(_event);
            await _context.SaveChangesAsync();

            // Optional: return event with stadium data
            await _context.Entry(_event).Reference(e => e.Stadium).LoadAsync();

            return _event;
        }

        public async Task<Event?> Update(Event _event)
        {
            var existingEvent = await _context.Events.FindAsync(_event.Id);
            if (existingEvent == null)
                return null;

            existingEvent.Name = _event.Name;
            existingEvent.Date = _event.Date;
            existingEvent.Description = _event.Description;
            existingEvent.StadiumId = _event.StadiumId;


            await _context.SaveChangesAsync();
            return existingEvent;
        }

        public async Task<bool> Delete(int id)
        {
            var _event = await _context.Events.FindAsync(id);
            if (_event == null)
                return false;

            _context.Events.Remove(_event);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
