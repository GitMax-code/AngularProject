using AngularProject.Server.Models;

namespace AngularProject.Server.Services
{
    public interface IReservationService
    {
        Task<IEnumerable<Reservation>> List();
        Task<Reservation?> Get(int id);
        Task<Reservation> Create(Reservation reservation);
        Task<Reservation?> Update(Reservation reservation);
        Task<bool> Delete(int id);
    }
}


