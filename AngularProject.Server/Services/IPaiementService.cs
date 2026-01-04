using AngularProject.Server.Models;

namespace AngularProject.Server.Services
{
    public interface IPaiementService
    {
        Task<IEnumerable<Paiement>> List();
        Task<Paiement?> Get(int id);
        Task<Paiement> Create(Paiement paiement);
        Task<Paiement?> Update(Paiement paiement);
        Task<bool> Delete(int id);
    }
}
