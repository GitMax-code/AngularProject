using AngularProject.Server.Models;
using Microsoft.EntityFrameworkCore;

namespace AngularProject.Server.Services
{
    public class StadiumService : IStadiumService
    {
        private readonly ProjectDbContext _context;

        public StadiumService(ProjectDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<Stadium>> List()
        {
            return await _context.Stadiums.ToListAsync();
        }

        public async Task<Stadium?> Get(int id)
        {
            return await _context.Stadiums.FindAsync(id);
        }

        public async Task<Stadium> Create(Stadium stadium)
        {
            _context.Stadiums.Add(stadium);
            await _context.SaveChangesAsync();
            return stadium;
        }

        public async Task<Stadium?> Update(Stadium stadium)
        {
            var existingStadium = await _context.Stadiums.FindAsync(stadium.Id);
            if (existingStadium == null)
                return null;

            existingStadium.Name = stadium.Name;
            existingStadium.Capacity = stadium.Capacity;
            existingStadium.TarifZone = stadium.TarifZone;
            existingStadium.Length = stadium.Length;
            existingStadium.Width = stadium.Width;



            await _context.SaveChangesAsync();
            return existingStadium;
        }

        public async Task<bool> Delete(int id)
        {
            var stadium = await _context.Stadiums.FindAsync(id);
            if (stadium == null)
                return false;

            _context.Stadiums.Remove(stadium);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
