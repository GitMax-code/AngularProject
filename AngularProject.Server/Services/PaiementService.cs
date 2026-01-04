using AngularProject.Server.Models;
using Microsoft.EntityFrameworkCore;

namespace AngularProject.Server.Services
{
    public class PaiementService : IPaiementService
    {
        private readonly ProjectDbContext _context;

        public PaiementService(ProjectDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<Paiement>> List()
        {
            return await _context.Paiements.ToListAsync();
        }

        public async Task<Paiement?> Get(int id)
        {
            return await _context.Paiements.FindAsync(id);
        }

        public async Task<Paiement> Create(Paiement paiement)
        {
            _context.Paiements.Add(paiement);
            await _context.SaveChangesAsync();
            return paiement;
        }

        public async Task<Paiement?> Update(Paiement paiement)
        {
            var existingPaiement = await _context.Paiements.FindAsync(paiement.Id);
            if (existingPaiement == null)
                return null;

            existingPaiement.Reference = paiement.Reference;
            existingPaiement.price = paiement.price;
            existingPaiement.Statut = paiement.Statut;
            existingPaiement.ReservationId = paiement.ReservationId;


            await _context.SaveChangesAsync();
            return existingPaiement;
        }

        public async Task<bool> Delete(int id)
        {
            var paiement = await _context.Paiements.FindAsync(id);
            if (paiement == null)
                return false;

            _context.Paiements.Remove(paiement);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
